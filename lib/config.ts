import "server-only";

/**
 * Deployment knobs. Everything has a local-devnet default so the demo runs
 * with `pnpm dev` after `make dev` / `make indexer` in the chain repo.
 */
export const config = {
  rpc: process.env.MABED_RPC ?? "http://127.0.0.1:26657",
  indexer: process.env.MABED_INDEXER ?? "http://127.0.0.1:8088",
  /**
   * Dev-only merchant key (the SDK example account). Replace it with a key
   * funded on your network, or point the env at a KMS-backed signer later.
   */
  mnemonic:
    process.env.MABED_MERCHANT_MNEMONIC ??
    "alcohol woman abuse must during monitor noble actual mixed trade anger aisle",
  appSlug: process.env.MABED_APP_SLUG ?? "food-courty",
  publicUrl: (process.env.PUBLIC_BASE_URL ?? "http://127.0.0.1:3000").replace(
    /\/+$/,
    "",
  ),
  walletUrl: (
    process.env.NEXT_PUBLIC_WALLET_URL ?? "http://localhost:5174"
  ).replace(/\/+$/, ""),
  webhookSecret: process.env.MABED_WEBHOOK_SECRET ?? "",
  deliveryFee: process.env.SHOP_DELIVERY_FEE ?? "3.00",
  dbPath: process.env.SHOP_DB_PATH ?? "",
} as const;

export const webhookPath = "/api/webhooks/mabed";
