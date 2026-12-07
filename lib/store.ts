import "server-only";

import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { config } from "./config";
import type {
  Fulfilment,
  Order,
  OrderEvent,
  OrderItemSnapshot,
  OrderStatus,
  WebhookDelivery,
} from "./types";

export type {
  Fulfilment,
  Order,
  OrderEvent,
  OrderItemSnapshot,
  OrderStatus,
  WebhookDelivery,
} from "./types";

interface OrderRow {
  id: string;
  number: number;
  status: OrderStatus;
  fulfilment: Fulfilment;
  customer_name: string;
  customer_phone: string;
  address: string | null;
  comment: string | null;
  items_json: string;
  subtotal: string;
  delivery_fee: string;
  total: string;
  intent_id: string | null;
  payer: string | null;
  tx_hash: string | null;
  paid_at: number | null;
  refund_tx: string | null;
  refunded_at: number | null;
  created_at: number;
  updated_at: number;
  expires_at: number;
}

const globalForDb = globalThis as unknown as { __foodCourtyDb?: DatabaseSync };

function open(): DatabaseSync {
  const file =
    config.dbPath || path.join(process.cwd(), "data", "shop.db");
  mkdirSync(path.dirname(file), { recursive: true });
  const database = new DatabaseSync(file);
  database.exec("PRAGMA journal_mode = WAL");
  database.exec("PRAGMA foreign_keys = ON");
  database.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      number INTEGER NOT NULL UNIQUE,
      status TEXT NOT NULL,
      fulfilment TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      address TEXT,
      comment TEXT,
      items_json TEXT NOT NULL,
      subtotal TEXT NOT NULL,
      delivery_fee TEXT NOT NULL,
      total TEXT NOT NULL,
      intent_id TEXT,
      payer TEXT,
      tx_hash TEXT,
      paid_at INTEGER,
      refund_tx TEXT,
      refunded_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);
    CREATE INDEX IF NOT EXISTS orders_intent_idx ON orders(intent_id);

    CREATE TABLE IF NOT EXISTS order_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      detail TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS order_events_order_idx
      ON order_events(order_id, id);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      order_id TEXT,
      payload TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS webhook_events_created_idx
      ON webhook_events(created_at DESC);
  `);
  return database;
}

function db(): DatabaseSync {
  globalForDb.__foodCourtyDb ??= open();
  return globalForDb.__foodCourtyDb;
}

export function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    fulfilment: row.fulfilment,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      address: row.address ?? undefined,
      comment: row.comment ?? undefined,
    },
    items: JSON.parse(row.items_json) as OrderItemSnapshot[],
    subtotal: row.subtotal,
    deliveryFee: row.delivery_fee,
    total: row.total,
    intentId: row.intent_id ?? undefined,
    payer: row.payer ?? undefined,
    txHash: row.tx_hash ?? undefined,
    paidAt: row.paid_at ?? undefined,
    refundTx: row.refund_tx ?? undefined,
    refundedAt: row.refunded_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    expiresAt: row.expires_at,
  };
}

export interface NewOrder {
  id: string;
  status: OrderStatus;
  fulfilment: Fulfilment;
  customer: Order["customer"];
  items: OrderItemSnapshot[];
  subtotal: string;
  deliveryFee: string;
  total: string;
  createdAt: number;
  expiresAt: number;
}

export function insertOrder(order: NewOrder): Order {
  const next = db()
    .prepare("SELECT COALESCE(MAX(number), 1000) + 1 AS number FROM orders")
    .get() as { number: number };
  const now = Math.floor(Date.now() / 1000);
  db()
    .prepare(
      `INSERT INTO orders (
        id, number, status, fulfilment, customer_name, customer_phone,
        address, comment, items_json, subtotal, delivery_fee, total,
        created_at, updated_at, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      order.id,
      next.number,
      order.status,
      order.fulfilment,
      order.customer.name,
      order.customer.phone,
      order.customer.address ?? null,
      order.customer.comment ?? null,
      JSON.stringify(order.items),
      order.subtotal,
      order.deliveryFee,
      order.total,
      order.createdAt,
      now,
      order.expiresAt,
    );
  addEvent(order.id, "created", `#${next.number}`);
  return getOrder(order.id)!;
}

export function getOrder(id: string): Order | undefined {
  const row = db()
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(id) as OrderRow | undefined;
  return row ? toOrder(row) : undefined;
}

export function getOrderByIntent(intentId: string): Order | undefined {
  const row = db()
    .prepare("SELECT * FROM orders WHERE intent_id = ?")
    .get(intentId) as OrderRow | undefined;
  return row ? toOrder(row) : undefined;
}

export function listOrders(limit = 100): Order[] {
  const rows = db()
    .prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT ?")
    .all(limit) as unknown as OrderRow[];
  return rows.map(toOrder);
}

export function setOrderIntent(
  id: string,
  intentId: string,
  expiresAt: number,
): void {
  db()
    .prepare(
      "UPDATE orders SET intent_id = ?, expires_at = ?, updated_at = ? WHERE id = ?",
    )
    .run(intentId, expiresAt, Math.floor(Date.now() / 1000), id);
}

export function deleteOrder(id: string): void {
  db().prepare("DELETE FROM order_events WHERE order_id = ?").run(id);
  db().prepare("DELETE FROM orders WHERE id = ?").run(id);
}

export function setOrderStatus(
  id: string,
  status: OrderStatus,
  detail?: string,
): Order | undefined {
  const order = getOrder(id);
  if (!order) return undefined;
  db()
    .prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?")
    .run(status, Math.floor(Date.now() / 1000), id);
  addEvent(id, status, detail);
  return getOrder(id);
}

export function markPaid(
  id: string,
  payer: string | undefined,
  txHash: string | undefined,
  amount?: string,
): Order | undefined {
  const order = getOrder(id);
  if (!order || order.paidAt) return order;
  const now = Math.floor(Date.now() / 1000);
  db()
    .prepare(
      `UPDATE orders
         SET status = 'paid', payer = ?, tx_hash = ?, paid_at = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(payer ?? null, txHash ?? null, now, now, id);
  addEvent(
    id,
    "paid",
    amount ? `${amount}${payer ? ` · ${payer}` : ""}` : payer,
  );
  return getOrder(id);
}

/** Fills in payment metadata that a slower webhook knows and polling does not. */
export function attachPayment(
  id: string,
  payer?: string,
  txHash?: string,
): Order | undefined {
  if (!payer && !txHash) return getOrder(id);
  db()
    .prepare(
      `UPDATE orders
         SET payer = COALESCE(payer, ?), tx_hash = COALESCE(tx_hash, ?), updated_at = ?
       WHERE id = ?`,
    )
    .run(
      payer ?? null,
      txHash ?? null,
      Math.floor(Date.now() / 1000),
      id,
    );
  return getOrder(id);
}

export function markRefunded(id: string, txHash: string): Order | undefined {
  const now = Math.floor(Date.now() / 1000);
  db()
    .prepare(
      `UPDATE orders
         SET status = 'refunded', refund_tx = ?, refunded_at = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(txHash, now, now, id);
  addEvent(id, "refunded", txHash);
  return getOrder(id);
}

export function addEvent(
  orderId: string,
  kind: string,
  detail?: string,
): void {
  db()
    .prepare(
      "INSERT INTO order_events (order_id, kind, detail, created_at) VALUES (?, ?, ?, ?)",
    )
    .run(orderId, kind, detail ?? null, Math.floor(Date.now() / 1000));
}

export function listEvents(orderId: string): OrderEvent[] {
  const rows = db()
    .prepare(
      "SELECT id, kind, detail, created_at FROM order_events WHERE order_id = ? ORDER BY id",
    )
    .all(orderId) as unknown as {
    id: number;
    kind: string;
    detail: string | null;
    created_at: number;
  }[];
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    detail: row.detail ?? undefined,
    createdAt: row.created_at,
  }));
}

export function getSetting(key: string): string | undefined {
  const row = db()
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get(key) as { value: string } | undefined;
  return row?.value;
}

export function setSetting(key: string, value: string): void {
  db()
    .prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .run(key, value);
}

export function recordWebhookEvent(
  id: string,
  type: string,
  orderId: string | undefined,
  payload: string,
): boolean {
  const result = db()
    .prepare(
      "INSERT OR IGNORE INTO webhook_events (id, type, order_id, payload, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run(id, type, orderId ?? null, payload, Math.floor(Date.now() / 1000));
  return Number(result.changes) > 0;
}

export function listWebhookEvents(limit = 30): WebhookDelivery[] {
  const rows = db()
    .prepare(
      "SELECT id, type, order_id, created_at FROM webhook_events ORDER BY created_at DESC LIMIT ?",
    )
    .all(limit) as unknown as {
    id: string;
    type: string;
    order_id: string | null;
    created_at: number;
  }[];
  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    orderId: row.order_id ?? undefined,
    receivedAt: row.created_at,
  }));
}

/** Removes dev orders older than `days`. Handy while iterating. */
export function pruneOldOrders(days = 7): number {
  const cutoff = Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
  const result = db()
    .prepare("DELETE FROM orders WHERE created_at < ?")
    .run(cutoff);
  return Number(result.changes);
}
