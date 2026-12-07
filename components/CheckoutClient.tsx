"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatMoney, sumBase } from "@/lib/money";
import type { Fulfilment } from "@/lib/types";
import { useCart, useLang, useT } from "./Providers";
import { ArrowIcon } from "./CartDrawer";

export function CheckoutClient({ deliveryFee }: { deliveryFee: string }) {
  const cart = useCart();
  const lang = useLang();
  const t = useT();
  const router = useRouter();

  const [fulfilment, setFulfilment] = useState<Fulfilment>("delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fee = fulfilment === "delivery" ? deliveryFee : "0";
  const total = sumBase([cart.subtotal, fee]);

  if (cart.hydrated && cart.detailed.length === 0) {
    return (
      <div className="empty-state">
        <h1>{t("checkout.empty")}</h1>
        <p>{t("cart.emptyHint")}</p>
        <Link className="btn btn--ink" href="/#menu">
          {t("checkout.emptyCta")}
          <ArrowIcon />
        </Link>
      </div>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!name.trim() || !phone.trim() || (fulfilment === "delivery" && !address.trim())) {
      setError(t("checkout.required"));
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fulfilment,
          customer: { name, phone, address, comment },
          items: cart.detailed.map((line) => ({
            itemId: line.itemId,
            qty: line.qty,
            extras: line.extras,
          })),
        }),
      });
      const payload = (await response.json()) as {
        id?: string;
        error?: string;
      };
      if (!response.ok || !payload.id) {
        throw new Error(payload.error ?? t("checkout.error"));
      }
      cart.clear();
      router.push(`/order/${payload.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("checkout.error"));
      setSubmitting(false);
    }
  };

  return (
    <form className="checkout" onSubmit={submit}>
      <div className="checkout__form">
        <section className="panel">
          <div className="panel__head">
            <h2>{t("checkout.fulfilment")}</h2>
          </div>
          <div className="segmented" role="group">
            {(
              [
                ["delivery", t("checkout.delivery")],
                ["pickup", t("checkout.pickup")],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={fulfilment === value ? "is-active" : ""}
                aria-pressed={fulfilment === value}
                onClick={() => setFulfilment(value)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="form-grid form-grid--wide" style={{ marginTop: 16 }}>
            {fulfilment === "delivery" ? (
              <label className="field">
                <span className="field-label">{t("checkout.address")}</span>
                <input
                  className="input"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder={t("checkout.addressPlaceholder")}
                  autoComplete="street-address"
                />
              </label>
            ) : (
              <div className="field">
                <span className="field-label">{t("checkout.pickupPoint")}</span>
                <div className="notice">
                  <span aria-hidden="true">●</span>
                  {t("checkout.pickupPointValue")}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2>{t("checkout.name")}</h2>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">{t("checkout.name")}</span>
              <input
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t("checkout.namePlaceholder")}
                autoComplete="name"
              />
            </label>
            <label className="field">
              <span className="field-label">{t("checkout.phone")}</span>
              <input
                className="input"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder={t("checkout.phonePlaceholder")}
                autoComplete="tel"
                inputMode="tel"
              />
            </label>
          </div>
          <label className="field" style={{ marginTop: 14 }}>
            <span className="field-label">{t("checkout.comment")}</span>
            <textarea
              className="textarea"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={t("checkout.commentPlaceholder")}
            />
          </label>
        </section>

        {error ? <p className="error-text">{error}</p> : null}

        <div className="notice">{t("checkout.paymentNote")}</div>
      </div>

      <aside className="checkout__aside">
        <section className="panel">
          <div className="panel__head">
            <h2>{t("checkout.summary")}</h2>
            <span>{cart.count}</span>
          </div>

          {cart.detailed.map((line) => (
            <div className="mini-line" key={line.key}>
              <Image
                src={line.item.image}
                alt=""
                width={46}
                height={46}
              />
              <div>
                <div className="mini-line__name">
                  {line.item.name[lang]} × {line.qty}
                </div>
                {line.extrasDetailed.length > 0 ? (
                  <div className="mini-line__sub">
                    {line.extrasDetailed
                      .map((extra) => extra.name[lang])
                      .join(" · ")}
                  </div>
                ) : null}
              </div>
              <span className="mini-line__total">
                {formatMoney(line.lineTotal, lang)}
              </span>
            </div>
          ))}

          <div className="summary-line" style={{ marginTop: 10 }}>
            <span>{t("cart.subtotal")}</span>
            <span>{formatMoney(cart.subtotal, lang)}</span>
          </div>
          <div className="summary-line">
            <span>{t("checkout.deliveryFee")}</span>
            <span>
              {fee === "0" ? t("cart.free") : formatMoney(fee, lang)}
            </span>
          </div>
          <div className="summary-line summary-line--total">
            <span>{t("checkout.total")}</span>
            <strong>{formatMoney(total, lang)}</strong>
          </div>

          <button
            className="btn btn--ink btn--block"
            type="submit"
            disabled={submitting}
            style={{ marginTop: 14 }}
          >
            {submitting ? "…" : t("checkout.place")}
            <ArrowIcon />
          </button>
        </section>

        <Link className="link-quiet" href="/#menu">
          {t("checkout.back")}
        </Link>
      </aside>
    </form>
  );
}
