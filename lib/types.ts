import type { Localized } from "./menu";

export type OrderStatus =
  | "awaiting_payment"
  | "paid"
  | "preparing"
  | "ready"
  | "completed"
  | "expired"
  | "cancelled"
  | "refunded";

export type Fulfilment = "delivery" | "pickup";

export interface OrderItemSnapshot {
  itemId: string;
  name: Localized;
  image: string;
  qty: number;
  unitPrice: string;
  lineTotal: string;
  extras: { id: string; name: Localized; price: string }[];
}

export interface Order {
  id: string;
  number: number;
  status: OrderStatus;
  fulfilment: Fulfilment;
  customer: {
    name: string;
    phone: string;
    address?: string;
    comment?: string;
  };
  items: OrderItemSnapshot[];
  subtotal: string;
  deliveryFee: string;
  total: string;
  intentId?: string;
  payer?: string;
  txHash?: string;
  paidAt?: number;
  refundTx?: string;
  refundedAt?: number;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

export interface OrderEvent {
  id: number;
  kind: string;
  detail?: string;
  createdAt: number;
}

export interface WebhookDelivery {
  id: string;
  type: string;
  orderId?: string;
  receivedAt: number;
}

/** Order payload sent to the browser. */
export interface OrderView extends Order {
  payLink: string;
  intentUri: string;
}

export interface StoreOrderView extends OrderView {
  events: OrderEvent[];
}

export interface MandateInfo {
  id: string;
  owner: string;
  limitPerPeriod: string;
  periodSeconds: number;
  spentInPeriod: string;
  totalSpent: string;
  chargeCount: number;
  createdAt: number;
  status: number;
  memo: string;
}

export interface MandateChargeInfo {
  orderId: string;
  amount: string;
  chargedAt: number;
  height: number;
}
