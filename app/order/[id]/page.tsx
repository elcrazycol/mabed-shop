import Link from "next/link";

import { ArrowIcon } from "@/components/CartDrawer";
import { OrderTracker } from "@/components/OrderTracker";
import { t } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import { storeView } from "@/lib/orders";
import { getOrder } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lang = await getLang();
  const order = getOrder(id);

  if (!order) {
    return (
      <main className="page">
        <div className="empty-state">
          <h1>{t(lang, "order.missing")}</h1>
          <p>{t(lang, "order.missingHint")}</p>
          <Link className="btn btn--ink" href="/#menu">
            {t(lang, "order.toMenu")}
            <ArrowIcon />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page order">
      <OrderTracker initial={storeView(order)} />
    </main>
  );
}
