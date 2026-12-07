"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useCart, useLang, useT } from "./Providers";
import type { Lang } from "@/lib/menu";

function LanguageSwitch() {
  const lang = useLang();
  const router = useRouter();

  const choose = (next: Lang) => {
    if (next === lang) return;
    document.cookie = `fc_lang=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };

  return (
    <div className="lang-switch" aria-label="Language">
      {(["ru", "en"] as const).map((item) => (
        <button
          key={item}
          type="button"
          className={item === lang ? "is-active" : ""}
          aria-pressed={item === lang}
          onClick={() => choose(item)}
        >
          {item.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function Header() {
  const t = useT();
  const cart = useCart();
  const pathname = usePathname();

  const nav = [
    { href: "/#menu", label: t("nav.menu"), active: pathname === "/" },
    { href: "/club", label: t("nav.club"), active: pathname.startsWith("/club") },
    { href: "/admin", label: t("nav.admin"), active: pathname.startsWith("/admin") },
  ];

  return (
    <header className="site-head">
      <div className="site-head__inner">
        <Link className="wordmark" href="/" aria-label="FOOD COURTY">
          <span>FOOD</span>
          <span className="wordmark__accent">COURTY</span>
          <span className="wordmark__dot" aria-hidden="true" />
        </Link>

        <nav className="site-nav" aria-label="Main">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={item.active ? "is-active" : ""}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="site-head__actions">
          <LanguageSwitch />
          <button
            type="button"
            className="cart-button"
            onClick={cart.openCart}
            aria-label={`${t("nav.cart")} · ${cart.count}`}
          >
            <span>{t("nav.cart")}</span>
            <span className="cart-button__count">{cart.count}</span>
          </button>
        </div>
      </div>

      <nav className="mobile-nav" aria-label="Mobile">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={item.active ? "is-active" : ""}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
