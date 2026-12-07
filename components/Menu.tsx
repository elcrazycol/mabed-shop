"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import {
  CATEGORIES,
  itemsOf,
  type MenuExtra,
  type MenuItem,
} from "@/lib/menu";
import { formatMoney, sumBase, toBase } from "@/lib/money";
import { useCart, useLang, useT } from "./Providers";
import { ArrowIcon } from "./CartDrawer";

export function Menu() {
  const lang = useLang();
  const t = useT();
  const cart = useCart();
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1400);
    return () => clearTimeout(timer);
  }, [toast]);

  const quickAdd = (item: MenuItem) => {
    if (item.extras?.length) {
      setSelected(item);
      return;
    }
    cart.add(item.id, [], 1);
    setToast(t("item.added"));
  };

  return (
    <>
      <nav className="menu-nav" aria-label={t("nav.menu")}>
        <div className="menu-nav__inner">
          {CATEGORIES.map((category) => (
            <a key={category.id} href={`#${category.id}`}>
              {category.name[lang]}
            </a>
          ))}
        </div>
      </nav>

      <div className="menu-sections">
        {CATEGORIES.map((category) => {
          const items = itemsOf(category.id);
          if (items.length === 0) return null;
          return (
            <section className="menu-section" id={category.id} key={category.id}>
              <header className="menu-section__head">
                <div>
                  <h2>{category.name[lang]}</h2>
                  <p>{category.note[lang]}</p>
                </div>
              </header>

              <div className="menu-grid" data-count={items.length}>
                {items.map((item) => (
                  <article className="menu-card" key={item.id}>
                    <button
                      type="button"
                      className="menu-card__media"
                      onClick={() => setSelected(item)}
                      aria-label={item.name[lang]}
                    >
                      <Image
                        src={item.image}
                        alt={item.name[lang]}
                        width={900}
                        height={675}
                        sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                      />
                      {item.badge ? (
                        <span className="menu-card__badge">{item.badge[lang]}</span>
                      ) : null}
                    </button>

                    <div className="menu-card__body">
                      <button
                        type="button"
                        className="menu-card__text"
                        onClick={() => setSelected(item)}
                      >
                        <h3>{item.name[lang]}</h3>
                        <p>{item.description[lang]}</p>
                      </button>

                      <div className="menu-card__foot">
                        <span className="price">{formatMoney(toBase(item.price), lang)}</span>
                        <button
                          type="button"
                          className="add-button"
                          onClick={() => quickAdd(item)}
                          aria-label={`${t("menu.add")} · ${item.name[lang]}`}
                        >
                          <PlusIcon />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {selected ? (
        <Portal>
          <ItemSheet
            item={selected}
            onClose={() => setSelected(null)}
            onAdded={() => {
              setSelected(null);
              setToast(t("item.added"));
            }}
          />
        </Portal>
      ) : null}

      <Portal>
        <div className={`toast ${toast ? "is-visible" : ""}`} role="status">
          {toast}
        </div>
      </Portal>
    </>
  );
}

function Portal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}

function ItemSheet({
  item,
  onClose,
  onAdded,
}: {
  item: MenuItem;
  onClose: () => void;
  onAdded: () => void;
}) {
  const lang = useLang();
  const t = useT();
  const cart = useCart();
  const [extras, setExtras] = useState<string[]>([]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const chosen = useMemo(
    () =>
      (item.extras ?? []).filter((extra) => extras.includes(extra.id)),
    [item.extras, extras],
  );
  const unitPrice = sumBase([
    toBase(item.price),
    ...chosen.map((extra) => toBase(extra.price)),
  ]);
  const total = (BigInt(unitPrice) * BigInt(qty)).toString();

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={item.name[lang]}>
      <button
        className="sheet__overlay"
        type="button"
        aria-label={t("common.close")}
        onClick={onClose}
      />
      <div className="sheet__panel">
        <button
          className="sheet__close"
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
        >
          <CloseIcon />
        </button>

        <div className="sheet__media">
          <Image
            src={item.image}
            alt={item.name[lang]}
            width={1000}
            height={1000}
            sizes="(max-width: 800px) 100vw, 420px"
          />
        </div>

        <div className="sheet__body">
          <div className="sheet__head">
            <span className="eyebrow">{item.badge?.[lang] ?? t("menu.from")}</span>
            <h2>{item.name[lang]}</h2>
            <p>{item.description[lang]}</p>
          </div>

          {item.extras?.length ? (
            <div className="sheet__group">
              <span className="field-label">{t("item.extras")}</span>
              <div className="extra-list">
                {item.extras.map((extra) => (
                  <ExtraButton
                    key={extra.id}
                    extra={extra}
                    active={extras.includes(extra.id)}
                    lang={lang}
                    onToggle={() =>
                      setExtras((current) =>
                        current.includes(extra.id)
                          ? current.filter((id) => id !== extra.id)
                          : [...current, extra.id],
                      )
                    }
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div className="sheet__group">
            <span className="field-label">{t("item.quantity")}</span>
            <div className="qty-row">
              <div className="stepper stepper--large">
                <button
                  type="button"
                  onClick={() => setQty((value) => Math.max(1, value - 1))}
                  aria-label="-"
                >
                  −
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((value) => Math.min(20, value + 1))}
                  aria-label="+"
                >
                  +
                </button>
              </div>
              <span className="sheet__unit">{formatMoney(unitPrice, lang)}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn--ink btn--block sheet__cta"
            onClick={() => {
              cart.add(item.id, extras, qty);
              onAdded();
            }}
          >
            {t("item.addToCart")} · {formatMoney(total, lang)}
            <ArrowIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

function ExtraButton({
  extra,
  active,
  lang,
  onToggle,
}: {
  extra: MenuExtra;
  active: boolean;
  lang: "ru" | "en";
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={`extra-chip ${active ? "is-active" : ""}`}
      onClick={onToggle}
      aria-pressed={active}
    >
      <span>{extra.name[lang]}</span>
      <span>+{formatMoney(toBase(extra.price), lang)}</span>
    </button>
  );
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
