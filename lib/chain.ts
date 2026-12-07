import "server-only";

import { randomBytes } from "node:crypto";

import {
  IntentStatus,
  MandateStatus,
  addressFromBytes,
  addressToBytes,
  appIdFor,
  buildIntentUri,
  buildWalletIntentLink,
  buildWalletSubscribeLink,
  chargeMandate,
  connectIndexer,
  connectMabed,
  connectMabedQueries,
  createApp,
  createIntent,
  transfer,
  type MabedContext,
  type MabedQueries,
} from "@mabed/sdk";

import { config, webhookPath } from "./config";
import { CLUB } from "./menu";
import {
  getSetting,
  markPaid,
  setOrderStatus,
  setSetting,
  type Order,
} from "./store";
import type { MandateChargeInfo, MandateInfo } from "./types";

interface Chain {
  merchant: MabedContext;
  queries: MabedQueries;
  appId: string;
}

const globalForChain = globalThis as unknown as {
  __foodCourtyChain?: Promise<Chain>;
};

function getChain(): Promise<Chain> {
  globalForChain.__foodCourtyChain ??= connect();
  return globalForChain.__foodCourtyChain;
}

async function connect(): Promise<Chain> {
  const merchant = await connectMabed({
    rpc: config.rpc,
    mnemonic: config.mnemonic,
  });
  const queries = await connectMabedQueries(config.rpc);
  const appId = appIdFor(merchant.address, config.appSlug);
  await ensureApp(merchant, appId);
  return { merchant, queries, appId };
}

async function ensureApp(merchant: MabedContext, appId: string): Promise<void> {
  if (getSetting("app_id") === appId) return;
  try {
    const { response } = await createApp(merchant, {
      slug: config.appSlug,
      name: "FOOD COURTY",
      description: "Demo food court built on Mabed payments",
      uri: config.publicUrl,
    });
    // 1601: the app namespace already exists on this chain.
    if (response.code === 0 || response.code === 1601) {
      setSetting("app_id", appId);
      return;
    }
    console.warn("[chain] app namespace:", response.code, response.rawLog);
  } catch (error) {
    console.warn("[chain] app namespace unavailable:", error);
  }
}

export async function merchantAddress(): Promise<string> {
  return (await getChain()).merchant.address;
}

export { getChain };

interface WebhookInfo {
  id: string;
  url: string;
  secret: string;
}

const globalForWebhook = globalThis as unknown as {
  __foodCourtyWebhook?: Promise<WebhookInfo | undefined>;
};

/**
 * Registers the shop's webhook with the indexer once per process.
 * A missing indexer is not fatal: orders still settle through the polling
 * fallback on the order page.
 */
export function ensureWebhook(): Promise<WebhookInfo | undefined> {
  globalForWebhook.__foodCourtyWebhook ??= registerWebhook();
  return globalForWebhook.__foodCourtyWebhook;
}

async function registerWebhook(): Promise<WebhookInfo | undefined> {
  const url = `${config.publicUrl}${webhookPath}`;
  const indexer = connectIndexer(config.indexer);
  const storedId = getSetting("webhook_id");
  const storedSecret = getSetting("webhook_secret");
  const secret =
    config.webhookSecret ||
    storedSecret ||
    `whsec_${randomBytes(24).toString("hex")}`;

  try {
    const endpoints = await indexer.webhooks();
    const existing = endpoints.find((endpoint) => endpoint.url === url);
    if (
      existing &&
      storedId === existing.id &&
      storedSecret &&
      (!config.webhookSecret || storedSecret === config.webhookSecret)
    ) {
      return { id: existing.id, url, secret: storedSecret };
    }
    if (existing) {
      await indexer.deleteWebhook(existing.id).catch(() => undefined);
    }
    const created = await indexer.createWebhook({
      url,
      events: [
        "payment.intent.paid",
        "payment.intent.settled",
        "payment.intent.expired",
        "payment.mandate.charged",
      ],
      secret,
    });
    setSetting("webhook_id", created.webhook.id);
    setSetting("webhook_secret", created.secret);
    return { id: created.webhook.id, url, secret: created.secret };
  } catch (error) {
    console.warn("[webhook] registration failed:", error);
    // Allow a later request to retry after the indexer comes up.
    globalForWebhook.__foodCourtyWebhook = undefined;
    return undefined;
  }
}

export function webhookUrl(): string {
  return `${config.publicUrl}${webhookPath}`;
}

export function paymentLinks(intentId: string): {
  web: string;
  uri: string;
} {
  return {
    web: buildWalletIntentLink(config.walletUrl, intentId),
    uri: buildIntentUri(intentId),
  };
}

export async function clubLinks(
  lang: "ru" | "en",
  orderId: string,
): Promise<{ web: string; uri: string }> {
  const chain = await getChain();
  const options = {
    payee: chain.merchant.address,
    limitPerPeriod: CLUB.price,
    periodSeconds: CLUB.periodSeconds,
    orderId,
    memo: CLUB.memo[lang],
  };
  return {
    web: buildWalletSubscribeLink(config.walletUrl, options),
    uri: `mbd:subscribe?${new URLSearchParams({
      payee: options.payee,
      limit: options.limitPerPeriod,
      period: String(options.periodSeconds),
      order: options.orderId,
      memo: options.memo,
    }).toString()}`,
  };
}

/**
 * Creates the instant intent for an order. The merchant is the payee, so the
 * intent is signed by the shop's key and the customer only pays it.
 */
export async function createOrderIntent(
  order: Order,
): Promise<{ intentId: string; expiresAt: number }> {
  const chain = await getChain();
  const ttlSeconds = 20 * 60;
  const { intentId, response } = await createIntent(chain.merchant, {
    amount: order.total,
    orderId: order.id,
    memo: `FOOD COURTY #${order.number}`,
    metadata: JSON.stringify({
      order: order.id,
      number: order.number,
      items: order.items.length,
    }),
    instant: true,
    ttlSeconds,
    appId: chain.appId,
  });
  if (response.code !== 0) {
    throw new Error(response.rawLog || `intent failed (${response.code})`);
  }
  return {
    intentId,
    expiresAt: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
}

/**
 * Polling fallback for environments without a working indexer webhook.
 * Returns the updated order when the chain says it was paid.
 */
export async function refreshOrderFromChain(order: Order): Promise<Order> {
  if (!order.intentId || order.paidAt) return order;
  const chain = await getChain();
  const { intent } = await chain.queries.payments.Intent({
    intentId: order.intentId,
  });
  if (!intent) return order;

  if (
    intent.status === IntentStatus.INTENT_STATUS_PAID ||
    intent.status === IntentStatus.INTENT_STATUS_SETTLED
  ) {
    const payer = intent.payer.length
      ? addressFromBytes(intent.payer)
      : undefined;
    return (
      markPaid(
        order.id,
        payer,
        undefined,
        intent.amount[0]?.amount,
      ) ?? order
    );
  }
  if (
    intent.status === IntentStatus.INTENT_STATUS_EXPIRED ||
    intent.status === IntentStatus.INTENT_STATUS_CANCELLED
  ) {
    if (order.status === "awaiting_payment") {
      return (
        setOrderStatus(order.id, "expired", "expired on chain") ?? order
      );
    }
  }
  return order;
}

export async function refundOrder(order: Order): Promise<string> {
  if (!order.payer) throw new Error("order has no payer");
  const chain = await getChain();
  const response = await transfer(chain.merchant, {
    to: order.payer,
    amount: order.total,
    memo: `Refund FOOD COURTY #${order.number}`,
    orderId: `refund_${order.id}`,
  });
  if (response.code !== 0) {
    throw new Error(response.rawLog || `refund failed (${response.code})`);
  }
  return response.transactionHash;
}

export async function activeMandates(): Promise<MandateInfo[]> {
  const chain = await getChain();
  const { mandates } = await chain.queries.payments.MandatesByPayee({
    payee: addressToBytes(chain.merchant.address),
    status: MandateStatus.MANDATE_STATUS_ACTIVE,
  });
  return mandates.map((mandate) => ({
    id: mandate.mandateId,
    owner: addressFromBytes(mandate.owner),
    limitPerPeriod: mandate.limitPerPeriod,
    periodSeconds: mandate.periodSeconds,
    spentInPeriod: mandate.spentInPeriod,
    totalSpent: mandate.totalSpent,
    chargeCount: mandate.chargeCount,
    createdAt: mandate.createdAt,
    status: mandate.status,
    memo: mandate.memo,
  }));
}

export async function mandateCharges(
  mandateId: string,
): Promise<MandateChargeInfo[]> {
  const chain = await getChain();
  const { charges } = await chain.queries.payments.MandateCharges({ mandateId });
  return charges
    .map((charge) => ({
      orderId: charge.orderId,
      amount: charge.amount?.amount ?? "0",
      chargedAt: charge.chargedAt,
      height: charge.height,
    }))
    .sort((left, right) => right.chargedAt - left.chargedAt);
}

export interface ChargeResult {
  charged: boolean;
  amount?: string;
  txHash?: string;
  reason?: string;
}

/**
 * Charges one period of a club mandate. The order id is derived from the
 * mandate and period start, so pressing the button twice cannot double-charge.
 */
export async function chargeClub(mandateId: string): Promise<ChargeResult> {
  const chain = await getChain();
  const mandates = await activeMandates();
  const mandate = mandates.find((item) => item.id === mandateId);
  if (!mandate) return { charged: false, reason: "mandate is not active" };

  const remaining =
    BigInt(mandate.limitPerPeriod) - BigInt(mandate.spentInPeriod);
  if (remaining <= 0n) {
    return { charged: false, reason: "already charged for this period" };
  }
  const now = Math.floor(Date.now() / 1000);
  const periodIndex = Math.max(
    0,
    Math.floor((now - mandate.createdAt) / mandate.periodSeconds),
  );
  const periodStart = mandate.createdAt + periodIndex * mandate.periodSeconds;
  const orderId = `club_${mandate.id}_${periodStart}`;

  const response = await chargeMandate(chain.merchant, {
    mandateId: mandate.id,
    amount: remaining.toString(),
    orderId,
  });
  if (response.code !== 0) {
    throw new Error(response.rawLog || `charge failed (${response.code})`);
  }
  return {
    charged: true,
    amount: remaining.toString(),
    txHash: response.transactionHash,
  };
}
