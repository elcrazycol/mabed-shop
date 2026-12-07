import { NextResponse } from "next/server";

import {
  parseWebhookEvent,
  verifyWebhookSignature,
} from "@mabed/sdk";

import { ensureWebhook } from "@/lib/chain";
import { config } from "@/lib/config";
import { publishOrder } from "@/lib/bus";
import { orderView } from "@/lib/orders";
import {
  addEvent,
  attachPayment,
  getOrder,
  getOrderByIntent,
  markPaid,
  recordWebhookEvent,
  setOrderStatus,
} from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.text();
  const hook = await ensureWebhook();
  const secret = config.webhookSecret || hook?.secret;
  if (!secret) {
    return NextResponse.json(
      { error: "webhook is not configured" },
      { status: 503 },
    );
  }

  const timestamp = request.headers.get("x-mabed-timestamp") ?? "";
  const signature = request.headers.get("x-mabed-signature") ?? "";
  const valid = await verifyWebhookSignature({
    secret,
    timestamp,
    signature,
    body,
  });
  if (!valid) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let event;
  try {
    event = parseWebhookEvent(body);
  } catch {
    return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  }

  const intentId =
    typeof event.data.intent_id === "string" ? event.data.intent_id : undefined;
  const orderId =
    typeof event.data.order_id === "string" ? event.data.order_id : undefined;
  const order = orderId
    ? getOrder(orderId)
    : intentId
      ? getOrderByIntent(intentId)
      : undefined;

  recordWebhookEvent(event.id, event.type, order?.id, body);

  if (!order) {
    // Mandate charges and other events are still valid; they just have no
    // order to update in this demo.
    return NextResponse.json({ ok: true, matched: false });
  }

  if (
    event.type === "payment.intent.paid" ||
    event.type === "payment.intent.settled"
  ) {
    const rawAmount =
      typeof event.data.amount === "string" ? event.data.amount : undefined;
    const payer =
      typeof event.data.payer === "string" ? event.data.payer : undefined;
    if (!order.paidAt) {
      if (rawAmount && !rawAmount.startsWith(`${order.total}`)) {
        addEvent(order.id, "amount_mismatch", `${rawAmount} vs ${order.total}`);
      }
      markPaid(order.id, payer, event.tx_hash || undefined, rawAmount);
    } else {
      attachPayment(order.id, payer, event.tx_hash || undefined);
    }
    const current = getOrder(order.id);
    if (current) publishOrder(orderView(current));
  }

  if (
    event.type === "payment.intent.expired" &&
    order.status === "awaiting_payment"
  ) {
    const updated = setOrderStatus(order.id, "expired", "expired on chain");
    if (updated) publishOrder(orderView(updated));
  }

  return NextResponse.json({ ok: true, matched: true });
}
