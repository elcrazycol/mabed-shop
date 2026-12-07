import "server-only";

import { randomBytes } from "node:crypto";

import {
  createOrderIntent,
  ensureWebhook,
  paymentLinks,
  refundOrder as chainRefund,
} from "./chain";
import { config } from "./config";
import { publishOrder } from "./bus";
import {
  findExtra,
  findItem,
  type Lang,
} from "./menu";
import { priceToBase, sumBase } from "./money";
import {
  deleteOrder,
  getOrder,
  insertOrder,
  listEvents,
  markRefunded,
  setOrderIntent,
  setOrderStatus,
} from "./store";
import type {
  Fulfilment,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  OrderView,
  StoreOrderView,
} from "./types";

export interface CreateOrderInput {
  items: { itemId: string; qty: number; extras?: string[] }[];
  fulfilment: Fulfilment;
  customer: {
    name: string;
    phone: string;
    address?: string;
    comment?: string;
  };
}

const MAX_ITEMS = 40;
const MAX_QTY = 20;

export function orderView(order: Order): OrderView {
  const links = order.intentId
    ? paymentLinks(order.intentId)
    : { web: "", uri: "" };
  return { ...order, payLink: links.web, intentUri: links.uri };
}

export function storeView(order: Order): StoreOrderView {
  return { ...orderView(order), events: listEvents(order.id) };
}

export async function createOrder(input: CreateOrderInput): Promise<OrderView> {
  const items = buildItems(input.items);
  const subtotal = sumBase(items.map((item) => item.lineTotal));
  const deliveryFee =
    input.fulfilment === "delivery" ? priceToBase(config.deliveryFee) : "0";
  const total = sumBase([subtotal, deliveryFee]);
  const id = `ord_${randomBytes(8).toString("hex")}`;
  const now = Math.floor(Date.now() / 1000);

  const order = insertOrder({
    id,
    status: "awaiting_payment",
    fulfilment: input.fulfilment,
    customer: sanitizeCustomer(input.customer, input.fulfilment),
    items,
    subtotal,
    deliveryFee,
    total,
    createdAt: now,
    expiresAt: now + 20 * 60,
  });

  try {
    const [intent] = await Promise.all([
      createOrderIntent(order),
      ensureWebhook().catch(() => undefined),
    ]);
    setOrderIntent(order.id, intent.intentId, intent.expiresAt);
    return orderView(getOrder(order.id) ?? order);
  } catch (error) {
    deleteOrder(order.id);
    throw error;
  }
}

function buildItems(
  items: CreateOrderInput["items"],
): OrderItemSnapshot[] {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("order is empty");
  }
  if (items.length > MAX_ITEMS) throw new Error("too many lines");

  return items.map((line) => {
    const item = findItem(line.itemId);
    if (!item) throw new Error(`unknown item ${line.itemId}`);
    const qty = Math.floor(Number(line.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > MAX_QTY) {
      throw new Error("invalid quantity");
    }
    const extras = (line.extras ?? []).map((id) => {
      const extra = findExtra(item, id);
      if (!extra) throw new Error(`unknown extra ${id}`);
      return extra;
    });
    const unitPrice = sumBase([
      priceToBase(item.price),
      ...extras.map((extra) => priceToBase(extra.price)),
    ]);
    return {
      itemId: item.id,
      name: item.name,
      image: item.image,
      qty,
      unitPrice,
      lineTotal: (BigInt(unitPrice) * BigInt(qty)).toString(),
      extras: extras.map((extra) => ({
        id: extra.id,
        name: extra.name,
        price: priceToBase(extra.price),
      })),
    };
  });
}

function sanitizeCustomer(
  customer: CreateOrderInput["customer"],
  fulfilment: Fulfilment,
): Order["customer"] {
  const name = clean(customer.name, 80);
  const phone = clean(customer.phone, 40);
  if (!name) throw new Error("name is required");
  if (!phone) throw new Error("phone is required");
  const address = clean(customer.address, 200);
  if (fulfilment === "delivery" && !address) {
    throw new Error("address is required for delivery");
  }
  return {
    name,
    phone,
    address: fulfilment === "delivery" ? address : undefined,
    comment: clean(customer.comment, 300) || undefined,
  };
}

function clean(value: string | undefined, max: number): string {
  return (value ?? "").trim().slice(0, max);
}

/** Re-reads the order and asks the chain if payment landed while we waited. */
export async function refreshOrder(id: string): Promise<OrderView | undefined> {
  const order = getOrder(id);
  if (!order) return undefined;
  if (order.status === "awaiting_payment") {
    const { refreshOrderFromChain } = await import("./chain");
    try {
      const updated = await refreshOrderFromChain(order);
      if (updated.paidAt || updated.status !== order.status) {
        const view = orderView(updated);
        publishOrder(view);
        return view;
      }
    } catch (error) {
      console.warn("[order] chain poll failed:", error);
    }
  }
  return orderView(order);
}

export async function refund(orderId: string): Promise<OrderView> {
  const order = getOrder(orderId);
  if (!order) throw new Error("order not found");
  if (!order.payer) throw new Error("order was not paid");
  if (order.refundTx) throw new Error("already refunded");
  const txHash = await chainRefund(order);
  const updated = markRefunded(order.id, txHash);
  if (!updated) throw new Error("order not found");
  const view = orderView(updated);
  publishOrder(view);
  return view;
}

export async function renew(orderId: string): Promise<OrderView> {
  const order = getOrder(orderId);
  if (!order) throw new Error("order not found");
  const replacement = await createOrder({
    items: order.items.map((item) => ({
      itemId: item.itemId,
      qty: item.qty,
      extras: item.extras.map((extra) => extra.id),
    })),
    fulfilment: order.fulfilment,
    customer: order.customer,
  });
  if (order.status === "awaiting_payment" || order.status === "expired") {
    setOrderStatus(order.id, "cancelled", `renewed as ${replacement.id}`);
  }
  return replacement;
}

const ADMIN_TRANSITIONS: OrderStatus[] = [
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

export function advance(orderId: string, status: OrderStatus): OrderView {
  if (!ADMIN_TRANSITIONS.includes(status)) {
    throw new Error(`status ${status} is not a manual transition`);
  }
  const order = getOrder(orderId);
  if (!order) throw new Error("order not found");
  if (!order.paidAt && status !== "cancelled") {
    throw new Error("order is not paid");
  }
  const updated = setOrderStatus(orderId, status);
  if (!updated) throw new Error("order not found");
  const view = orderView(updated);
  publishOrder(view);
  return view;
}

export function formatOrderNumber(order: Order): string {
  return `#${order.number}`;
}

export function itemTitle(
  item: OrderItemSnapshot,
  lang: Lang,
): string {
  return item.name[lang];
}
