"use client";

import Image from "next/image";
import Link from "next/link";

import { formatMoney } from "@/lib/money";
import { useCart, useLang, useT } from "./Providers";

export function CartDrawer() {
  const cart = useCart();
  const lang = useLang();
  const t = useT();

  if (!cart.open) return null;

  const total = cart.subtotal;

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label={t("cart.title")}>
      <button
        className="drawer__overlay"
        type="button"
        aria-label={t("common.close")}
        onClick={cart.closeCart}
      />
      <aside className="drawer__panel">
        <header className="drawer__head">
          <h2>{t("cart.title")}</h2>
          <button
            className="icon-button"
            type="button"
            onClick={cart.closeCart}
            aria-label={t("common.close")}
          >
            <CloseIcon />
          </button>
        </header>

        {cart.detailed.length === 0 ? (
          <div className="drawer__empty">
            <span className="drawer__empty-disc" aria-hidden="true" />
            <h3>{t("cart.empty")}</h3>
            <p>{t("cart.emptyHint")}</p>
            <Link className="btn btn--ink" href="/#menu" onClick={cart.closeCart}>
              {t("cart.emptyCta")}
            </Link>
          </div>
        ) : (
          <>
            <div className="drawer__lines">
              {cart.detailed.map((line) => (
                <article className="drawer-line" key={line.key}>
                  <Image
                    src={line.item.image}
                    alt=""
                    width={96}
                    height={96}
                    className="drawer-line__image"
                  />
                  <div className="drawer-line__body">
                    <div className="drawer-line__title">
                      <h3>{line.item.name[lang]}</h3>
                      <span>{formatMoney(line.lineTotal, lang)}</span>
                    </div>
                    {line.extrasDetailed.length > 0 ? (
                      <p className="drawer-line__extras">
                        {line.extrasDetailed
                          .map((extra) => extra.name[lang])
                          .join(" · ")}
                      </p>
                    ) : null}
                    <div className="drawer-line__foot">
                      <div className="stepper">
                        <button
                          type="button"
                          onClick={() => cart.setQty(line.key, line.qty - 1)}
                          aria-label="-"
                        >
                          −
                        </button>
                        <span>{line.qty}</span>
                        <button
                          type="button"
                          onClick={() => cart.setQty(line.key, line.qty + 1)}
                          aria-label="+"
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="link-quiet"
                        type="button"
                        onClick={() => cart.remove(line.key)}
                      >
                        {t("cart.remove")}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <footer className="drawer__foot">
              <div className="drawer__row">
                <span>{t("cart.subtotal")}</span>
                <span>{formatMoney(cart.subtotal, lang)}</span>
              </div>
              <div className="drawer__row drawer__row--total">
                <span>{t("cart.total")}</span>
                <strong>{formatMoney(total, lang)}</strong>
              </div>
              <Link
                className="btn btn--ink btn--block"
                href="/checkout"
                onClick={cart.closeCart}
              >
                {t("cart.checkout")}
                <ArrowIcon />
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
