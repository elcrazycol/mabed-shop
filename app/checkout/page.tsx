import Link from "next/link";

import { ArrowIcon } from "@/components/CartDrawer";
import { CheckoutClient } from "@/components/CheckoutClient";
import { config } from "@/lib/config";
import { t } from "@/lib/i18n";
import { priceToBase } from "@/lib/money";
import { getLang } from "@/lib/server-lang";

export async function generateMetadata() {
  const lang = await getLang();
  return { title: t(lang, "checkout.title") };
}

export default async function CheckoutPage() {
  const lang = await getLang();

  return (
    <main className="page">
      <header className="section-head" style={{ marginBottom: 24 }}>
        <span className="eyebrow">
          <Link href="/">
            <ArrowIcon />
          </Link>
          {t(lang, "nav.cart")}
        </span>
        <h2>{t(lang, "checkout.title")}</h2>
        <p>{t(lang, "checkout.lead")}</p>
      </header>

      <CheckoutClient deliveryFee={priceToBase(config.deliveryFee)} />
    </main>
  );
}
