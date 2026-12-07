"use client";

import Link from "next/link";

import { useT } from "./Providers";

const walletUrl =
  process.env.NEXT_PUBLIC_WALLET_URL ?? "http://localhost:5174";

export function Footer() {
  const t = useT();

  return (
    <footer className="site-foot">
      <div className="site-foot__inner">
        <div className="site-foot__brand">
          <span className="wordmark wordmark--light">
            <span>FOOD</span>
            <span className="wordmark__accent">COURTY</span>
            <span className="wordmark__dot" aria-hidden="true" />
          </span>
          <p>{t("brand.tagline")}</p>
        </div>

        <div className="site-foot__links">
          <Link href="/#menu">{t("nav.menu")}</Link>
          <Link href="/club">{t("nav.club")}</Link>
          <Link href="/admin">{t("footer.admin")}</Link>
          <a href={walletUrl} target="_blank" rel="noreferrer">
            {t("footer.wallet")}
          </a>
        </div>

        <p className="site-foot__note">{t("footer.note")}</p>
      </div>
    </footer>
  );
}
