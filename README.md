# FOOD COURTY — Mabed demo shop

A working food-delivery storefront built on [Mabed](https://github.com/elcrazycol/mabed) payments. It is the
reference integration for merchants: instant checkout invoices, signed webhooks,
refunds, and a subscription club that charges through an on-chain mandate.

> Real food photos, demo money. The merchant key in `.env.example` is the public
> SDK devnet key — never use it on a real network.

## What it demonstrates

- **Menu and cart** — categories, extras, sizes, cart persisted in localStorage.
- **Instant checkout** — the server signs an `instant` intent as the payee; the
  customer only pays it. Funds settle to the merchant in the same block.
- **Wallet handoff** — a QR code and an `mbd:pay` link; the PWA variant opens
  the wallet with the invoice loaded.
- **Order status page** — live updates over SSE, with a polling fallback for
  environments where the indexer is unavailable.
- **Signed webhooks** — the shop registers its endpoint with the indexer on
  first use and verifies `X-Mabed-Signature` with HMAC-SHA256 before parsing.
- **Retries and delivery logs** — provided by the indexer; visible in the admin.
- **Refunds** — an on-chain transfer back to the payer, recorded on the order.
- **Subscription club** — a Mabed mandate with a 39 MBD monthly limit. The shop
  charges one period at a time with an idempotent order id.
- **RU / EN** — the locale is a cookie, so server-rendered pages keep it.
- **Admin** — orders, active mandates, charges, webhook deliveries.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript.
- `mabed-sdk` for chain calls; CosmJS under the hood.
- `node:sqlite` (Node 24) for orders, events, settings and webhook receipts.
- Plain CSS with a small design-token layer. Interactivity is client-side where
  it needs to be; every page is server-rendered first.

```
Browser ── HTTP ──> Next.js route handlers ──> mabed-sdk ──> Mabed RPC
   │                        │
   │                        ├── node:sqlite (orders, events, settings)
   │                        └── indexer (register webhook, read deliveries)
   │
   └── EventSource ── /api/orders/:id/events
```

## Run it

Prerequisites: Node 24+, pnpm 11+, and a local Mabed devnet + indexer.

```bash
# chain repo, terminal 1
make dev

# chain repo, terminal 2
make indexer

# wallet repo, terminal 3
pnpm dev            # http://localhost:5174

# this repo
pnpm install
cp .env.example .env.local
pnpm dev            # http://localhost:3000
```

The first order creates the app namespace
`app/<merchant>/food-courty` and registers
`http://127.0.0.1:3000/api/webhooks/mabed` with the indexer. Both operations are
idempotent.

### Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `MABED_RPC` | `http://127.0.0.1:26657` | Tendermint RPC |
| `MABED_INDEXER` | `http://127.0.0.1:8088` | Indexer API |
| `MABED_MERCHANT_MNEMONIC` | SDK dev key | Merchant signer |
| `MABED_APP_SLUG` | `food-courty` | App namespace slug |
| `PUBLIC_BASE_URL` | `http://127.0.0.1:3000` | Public origin for webhooks |
| `NEXT_PUBLIC_WALLET_URL` | `http://localhost:5174` | Wallet PWA origin |
| `MABED_WEBHOOK_SECRET` | generated | Force a specific webhook secret |
| `SHOP_DB_PATH` | `./data/shop.db` | SQLite file |
| `SHOP_DELIVERY_FEE` | `3.00` | Delivery fee in MBD |

The merchant needs a funded protocol account. The default SDK dev key already
has one on the local devnet; the wallet used for checkout needs MBD. Fund it
from the faucet or send a transfer from the merchant.

## Demo script

1. Add a Double Smash with cheddar and a cola to the cart.
2. Checkout as pickup, place the order.
3. On the order page, press **Открыть кошелёк**.
4. In the wallet, slide to pay. The order page flips to “Оплачен” by itself.
5. Open **Админка → Заказы** and move the order through
   “Готовить → Готов → Выдан”.
6. Press **Вернуть** to send the full amount back to the payer.
7. Open **Клуб**, press **Оформить в кошельке**, confirm the 39 MBD mandate.
8. In **Админка → Подписки**, charge the current period. The wallet shows the
   charge and the 100% spend ring.

### How the payment flow works

```
shop                         chain                     wallet
 │ createIntent(instant) ─────> │                         │
 │ sign as payee                │                         │
 │                              │ <──── payIntent ──────── │
 │ <── webhook intent.paid ─────│ (indexer)               │
 │ mark paid, SSE ──────────────────────────────────────> │
```

The intent is deterministic from `(payee, orderId)`, so retrying order creation
cannot produce a second invoice. The shop also polls
`payments.Intent` as a fallback; both paths are idempotent.

### How the club flow works

```
wallet                                chain
  │ createMandate(limit=39, period=30d) │
  │────────────────────────────────────>│
  │                                     │
shop                                  │
  │ chargeMandate(period order id) ────>│
  │ <── webhook mandate.charged ────────│
```

The shop lists active mandates with `MandatesByPayee`, shows the remaining
limit, and charges at most once per period. The order id is
`club_<mandateId>_<periodStart>`, which the chain treats as idempotent.

## Webhooks

The indexer sends:

```
X-Mabed-Event: payment.intent.paid
X-Mabed-Event-Id: evt_...
X-Mabed-Delivery: whd_...
X-Mabed-Timestamp: 1796665698
X-Mabed-Signature: sha256=<hex>
```

`app/api/webhooks/mabed/route.ts` verifies the raw body with
`verifyWebhookSignature` from the SDK, then parses it with `parseWebhookEvent`.
The secret is generated on registration and stored in SQLite; only the last
four characters are shown in the admin.

## Notes for real deployments

- **Admin has no auth.** It is a demo. Put it behind your staff login.
- **Keys belong in a KMS.** The merchant mnemonic is read from the environment
  for clarity. Use a remote signer or a KMS-backed key in production.
- **HTTPS webhooks.** The indexer accepts `http(s)`; production endpoints must
  be public and HTTPS.
- **Fee sponsorship.** New customers need MBD for gas; on production, add
  `x/feegrant` so onboarding and recovery are sponsored.
- **Images are stock links.** They point at Unsplash; replace them with your own
  CDN for a real shop.
- **Node 24.** `node:sqlite` is still marked experimental; swap in Postgres when
  you outgrow a single-process demo.

### Dependency pin

CosmJS 0.39 calls `bech32.decode(..., Infinity)` and `@scure/base` 2.4 rejects
that. `pnpm-workspace.yaml` pins `@scure/base` to `2.0.0`. Keep the pin until
CosmJS fixes the call.

## Scripts

```bash
pnpm dev         # next dev on :3000
pnpm typecheck   # tsc --noEmit
pnpm build       # production build
pnpm start       # next start on :3000
```

To reset the demo data, stop the server and delete `data/`.

## Layout

```
app/
  api/orders/…          create, read, refund, renew, status, SSE
  api/webhooks/mabed/   signed indexer webhook
  api/admin/…           club charge, webhook test
  checkout/              cart → order
  order/[id]/            live receipt and payment handoff
  club/                  subscription landing and wallet link
  admin/                 orders, mandates, deliveries
components/              header, menu, cart, checkout, order, admin
lib/
  chain.ts               merchant context, intents, refunds, mandates
  orders.ts              validation, totals, lifecycle, SSE publish
  store.ts               SQLite schema and queries
  menu.ts                products and extras
  money.ts               exact base-unit conversion
```

## License

MIT
