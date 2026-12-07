import { connectIndexer } from "@mabed/sdk";

import { AdminClient } from "@/components/AdminClient";
import { activeMandates, ensureWebhook, mandateCharges } from "@/lib/chain";
import { config } from "@/lib/config";
import { t } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import type { AdminDelivery, AdminMandate } from "@/lib/admin-types";
import { listOrders, listWebhookEvents } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const lang = await getLang();
  return { title: t(lang, "admin.title") };
}

export default async function AdminPage() {
  const orders = listOrders(60);
  const localEvents = listWebhookEvents(30);

  let mandates: AdminMandate[] = [];
  let chainDown = false;
  try {
    const list = await activeMandates();
    mandates = await Promise.all(
      list.map(async (mandate) => ({
        mandate,
        charges: await mandateCharges(mandate.id).catch(() => []),
      })),
    );
  } catch (error) {
    console.warn("[admin] chain unavailable:", error);
    chainDown = true;
  }

  let deliveries: AdminDelivery[] = [];
  let indexerDown = false;
  let hook;
  const registration = await ensureWebhook().catch(() => undefined);
  if (registration) {
    hook = {
      id: registration.id,
      url: registration.url,
      secretHint: `whsec_••••${registration.secret.slice(-4)}`,
      events: [
        "payment.intent.paid",
        "payment.intent.settled",
        "payment.intent.expired",
        "payment.mandate.charged",
      ],
    };
    try {
      const rows = await connectIndexer(config.indexer).deliveries(
        registration.id,
        30,
      );
      deliveries = rows.map((row) => ({
        id: row.id,
        eventType: row.event_type,
        status: row.status,
        attempts: row.attempts,
        responseCode: row.response_code,
        lastError: row.last_error,
        createdAt: row.created_at,
      }));
    } catch (error) {
      console.warn("[admin] deliveries unavailable:", error);
      indexerDown = true;
    }
  } else {
    indexerDown = true;
  }

  return (
    <main className="page admin">
      <AdminClient
        data={{
          orders,
          mandates,
          deliveries,
          hook,
          localEvents,
          chainDown,
          indexerDown,
        }}
      />
    </main>
  );
}
