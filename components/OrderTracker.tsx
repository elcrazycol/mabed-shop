"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { formatDate, itemsCount } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { OrderEvent, OrderView, StoreOrderView } from "@/lib/types";
import { useLang, useT } from "./Providers";

const STEPS = ["created", "paid", "preparing", "ready", "completed"] as const;

export function OrderTracker({ initial }: { initial: StoreOrderView }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [order, setOrder] = useState<OrderView>(initial);
  const [events, setEvents] = useState<OrderEvent[]>(initial.events);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/orders/${initial.id}`, {
        cache: "no-store",
      });
      if (!response.ok) return;
      const data = (await response.json()) as {
        order: OrderView;
        events: OrderEvent[];
      };
      setOrder(data.order);
      setEvents(data.events);
    } catch {
      // Polling is best-effort; SSE and the manual button remain.
    }
  }, [initial.id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const timer = setInterval(
      () => setNow(Math.floor(Date.now() / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (order.status !== "awaiting_payment" && order.status !== "expired") {
      return;
    }
    const timer = setInterval(() => void refresh(), 4000);
    return () => clearInterval(timer);
  }, [order.status, refresh]);

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    let closed = false;
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      if (closed) return;
      source = new EventSource(`/api/orders/${initial.id}/events`);
      source.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as {
            order: OrderView;
            events: OrderEvent[];
          };
          setOrder(data.order);
          setEvents(data.events);
        } catch {
          // Ignore malformed frames.
        }
      };
      source.onerror = () => {
        source?.close();
        if (!closed) retry = setTimeout(connect, 3500);
      };
    };

    connect();
    return () => {
      closed = true;
      if (retry) clearTimeout(retry);
      source?.close();
    };
  }, [initial.id]);

  const remaining = Math.max(0, order.expiresAt - now);
  const expired = order.status === "expired" || (order.status === "awaiting_payment" && remaining <= 0);
  const paid = Boolean(order.paidAt);

  const steps = useMemo(() => {
    const done = new Set<string>(["created"]);
    if (paid) done.add("paid");
    if (["preparing", "ready", "completed"].includes(order.status)) {
      done.add("paid");
      done.add("preparing");
    }
    if (["ready", "completed"].includes(order.status)) done.add("ready");
    if (order.status === "completed") done.add("completed");
    const latest = [...done].at(-1);
    return STEPS.map((step) => ({
      key: step,
      done: done.has(step),
      current: step === latest && order.status !== "completed",
      at: events.find((event) => event.kind === step)?.createdAt,
    }));
  }, [order.status, paid, events]);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setError(t("common.error"));
    }
  };

  const refund = async () => {
    if (!window.confirm(t("order.refundConfirm"))) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${order.id}/refund`, {
        method: "POST",
      });
      const payload = (await response.json()) as {
        order?: OrderView;
        error?: string;
      };
      if (!response.ok || !payload.order) {
        throw new Error(payload.error ?? t("order.refundError"));
      }
      setOrder(payload.order);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("order.refundError"));
    } finally {
      setBusy(false);
    }
  };

  const renew = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${order.id}/renew`, {
        method: "POST",
      });
      const payload = (await response.json()) as {
        id?: string;
        error?: string;
      };
      if (!response.ok || !payload.id) {
        throw new Error(payload.error ?? t("common.error"));
      }
      router.push(`/order/${payload.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("common.error"));
      setBusy(false);
    }
  };

  return (
    <>
      <header className="order__head">
        <div>
          <span className="eyebrow">
            {t("order.title")} · {formatDate(order.createdAt, lang)}
          </span>
          <h1>#{order.number}</h1>
          <p>
            {order.fulfilment === "delivery"
              ? t("order.delivery")
              : t("order.pickup")}{" "}
            ·{" "}
            {itemsCount(
              order.items.reduce((total, item) => total + item.qty, 0),
              lang,
            )}
          </p>
        </div>
        <span className={`status-chip is-${order.status}`}>
          {t(`order.status.${order.status}`)}
        </span>
      </header>

      <div className="order__grid">
        <div className="order__main">
          <section className="receipt">
            <div className="receipt__title">
              <h2>{t("order.items")}</h2>
              <span>{order.items.length}</span>
            </div>
            {order.items.map((item, index) => (
              <div className="receipt__line" key={`${item.itemId}-${index}`}>
                <div style={{ display: "flex", gap: 10 }}>
                  <Image
                    src={item.image}
                    alt=""
                    width={42}
                    height={42}
                    style={{ borderRadius: 10, objectFit: "cover" }}
                  />
                  <div>
                    <strong>
                      {item.name[lang]} × {item.qty}
                    </strong>
                    {item.extras.length > 0 ? (
                      <span style={{ display: "block" }}>
                        {item.extras.map((extra) => extra.name[lang]).join(" · ")}
                      </span>
                    ) : null}
                  </div>
                </div>
                <b>{formatMoney(item.lineTotal, lang)}</b>
              </div>
            ))}

            <div className="summary-line" style={{ marginTop: 8 }}>
              <span>{t("cart.subtotal")}</span>
              <span>{formatMoney(order.subtotal, lang)}</span>
            </div>
            <div className="summary-line">
              <span>{t("order.delivery")}</span>
              <span>
                {order.deliveryFee === "0"
                  ? t("cart.free")
                  : formatMoney(order.deliveryFee, lang)}
              </span>
            </div>
            <div className="receipt__total">
              <span>{t("order.totals")}</span>
              <strong>{formatMoney(order.total, lang)}</strong>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>{t("order.timeline")}</h2>
            </div>
            <div className="timeline">
              {steps.map((step) => (
                <div
                  className={`timeline__item ${step.done ? "is-done" : ""} ${
                    step.current ? "is-current" : ""
                  }`}
                  key={step.key}
                >
                  <p>{t(`order.timeline.${step.key}`)}</p>
                  <span>{step.at ? formatDate(step.at, lang) : ""}</span>
                </div>
              ))}
              {["refunded", "cancelled", "expired"].includes(order.status) ? (
                <div className="timeline__item is-current">
                  <p>{t(`order.timeline.${order.status}`)}</p>
                  <span />
                </div>
              ) : null}
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>
                {order.fulfilment === "delivery"
                  ? t("order.delivery")
                  : t("order.pickup")}
              </h2>
            </div>
            <dl className="facts">
              <div className="fact">
                <dt>{t("checkout.name")}</dt>
                <dd>{order.customer.name}</dd>
              </div>
              <div className="fact">
                <dt>{t("checkout.phone")}</dt>
                <dd>{order.customer.phone}</dd>
              </div>
              {order.fulfilment === "delivery" ? (
                <div className="fact">
                  <dt>{t("order.address")}</dt>
                  <dd>{order.customer.address}</dd>
                </div>
              ) : (
                <div className="fact">
                  <dt>{t("order.pickup")}</dt>
                  <dd>{t("order.pickupPoint")}</dd>
                </div>
              )}
              {order.customer.comment ? (
                <div className="fact">
                  <dt>{t("order.comment")}</dt>
                  <dd>{order.customer.comment}</dd>
                </div>
              ) : null}
              {order.txHash ? (
                <div className="fact">
                  <dt>{t("order.tx")}</dt>
                  <dd className="mono-line">
                    <button
                      className="link-quiet"
                      type="button"
                      onClick={() => copy(order.txHash!)}
                    >
                      {order.txHash.slice(0, 18)}… {copied ? "✓" : ""}
                    </button>
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>
        </div>

        <aside className="order__side">
          {expired ? (
            <section className="pay-card">
              <span className="pay-card__eyebrow">{t("order.status.expired")}</span>
              <div className="pay-card__amount">{formatMoney(order.total, lang)}</div>
              <p className="pay-card__lead">{t("order.pay.expired")}</p>
              <div className="pay-card__actions">
                <button
                  className="btn btn--tomato"
                  type="button"
                  onClick={renew}
                  disabled={busy}
                >
                  {t("order.pay.renew")}
                </button>
              </div>
            </section>
          ) : order.status === "awaiting_payment" ? (
            <section className="pay-card">
              <span className="pay-card__eyebrow">{t("order.pay.title")}</span>
              <div className="pay-card__amount">{formatMoney(order.total, lang)}</div>
              <p className="pay-card__lead">{t("order.pay.lead")}</p>

              <div className="pay-card__body">
                <div className="qr-box">
                  <QRCodeSVG
                    value={order.payLink}
                    size={148}
                    bgColor="#fffaf0"
                    fgColor="#171310"
                    level="M"
                    marginSize={0}
                  />
                </div>
                <div>
                  <p className="pay-card__hint">{t("order.pay.qrHint")}</p>
                  <button
                    className="link-quiet"
                    type="button"
                    onClick={() => copy(order.payLink)}
                    style={{ marginTop: 8 }}
                  >
                    {copied ? t("order.pay.copied") : t("order.pay.copy")}
                  </button>
                </div>
              </div>

              <div className="pay-card__countdown">
                <span>{t("order.pay.expires")}</span>
                <strong>
                  {String(Math.floor(remaining / 60)).padStart(2, "0")}:
                  {String(remaining % 60).padStart(2, "0")}
                </strong>
              </div>

              <div className="pay-card__actions">
                <a
                  className="btn btn--tomato"
                  href={order.payLink}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("order.pay.open")}
                </a>
                <button
                  className="btn btn--quiet"
                  type="button"
                  onClick={() => void refresh()}
                >
                  {t("order.pay.check")}
                </button>
              </div>
            </section>
          ) : (
            <section className="pay-card">
              <span className="pay-card__eyebrow">
                {t(`order.status.${order.status}`)}
              </span>
              <div className="pay-card__amount">{formatMoney(order.total, lang)}</div>
              <p className="pay-card__lead">
                {order.status === "refunded"
                  ? t("order.timeline.refunded")
                  : t("order.paidNote")}
              </p>
              {order.refundTx ? (
                <p className="pay-card__hint mono-line">
                  {t("order.tx")}: {order.refundTx.slice(0, 20)}…
                </p>
              ) : null}
            </section>
          )}

          {paid && !order.refundTx ? (
            <button
              className="link-quiet"
              type="button"
              onClick={refund}
              disabled={busy}
            >
              {t("order.refund")}
            </button>
          ) : null}

          {error ? <p className="error-text">{error}</p> : null}
        </aside>
      </div>
    </>
  );
}
