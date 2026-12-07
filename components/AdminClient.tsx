"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { AdminData } from "@/lib/admin-types";
import { formatDate, formatPeriod } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { Order, OrderStatus } from "@/lib/types";
import { useLang, useT } from "./Providers";

type Tab = "orders" | "club" | "webhooks";

function formatDelivery(value: string, lang: "ru" | "en"): string {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return value;
  return formatDate(Math.floor(time / 1000), lang);
}

export function AdminClient({ data }: { data: AdminData }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("orders");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (key: string, action: () => Promise<string | void>) => {
    setBusy(key);
    setError(null);
    setMessage(null);
    try {
      const result = await action();
      if (typeof result === "string") setMessage(result);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  };

  const setStatus = (order: Order, status: OrderStatus) =>
    run(`status-${order.id}`, async () => {
      const response = await fetch(`/api/orders/${order.id}/status`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? t("common.error"));
      }
    });

  const refund = (order: Order) => {
    if (!window.confirm(t("order.refundConfirm"))) return;
    void run(`refund-${order.id}`, async () => {
      const response = await fetch(`/api/orders/${order.id}/refund`, {
        method: "POST",
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? t("order.refundError"));
      }
      return t("order.refundDone");
    });
  };

  const charge = (mandateId: string) =>
    run(`charge-${mandateId}`, async () => {
      const response = await fetch("/api/admin/club/charge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mandateId }),
      });
      const payload = (await response.json()) as {
        charged?: boolean;
        amount?: string;
        reason?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? t("admin.club.chargeError"));
      }
      if (!payload.charged) {
        return payload.reason === "already charged for this period"
          ? t("admin.club.charged")
          : t("admin.club.chargeError");
      }
      return `${t("admin.club.next")}: +${formatMoney(payload.amount ?? "0", lang)}`;
    });

  const testHook = () =>
    run("webhook-test", async () => {
      const response = await fetch("/api/admin/webhooks/test", {
        method: "POST",
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? t("common.error"));
      }
      return t("admin.webhooks.testSent");
    });

  return (
    <>
      <header className="admin__head">
        <div>
          <span className="eyebrow">FOOD COURTY · Mabed</span>
          <h1>{t("admin.title")}</h1>
          <p>{t("admin.lead")}</p>
        </div>
        <button
          className="btn btn--ghost btn--small"
          type="button"
          onClick={() => router.refresh()}
        >
          {t("admin.refresh")}
        </button>
      </header>

      <div className="tabs" role="tablist">
        {(
          [
            ["orders", `admin.tab.orders`],
            ["club", `admin.tab.club`],
            ["webhooks", `admin.tab.webhooks`],
          ] as const
        ).map(([value, key]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={tab === value ? "is-active" : ""}
            onClick={() => {
              setTab(value);
              setError(null);
              setMessage(null);
            }}
          >
            {t(key)}
          </button>
        ))}
      </div>

      {message ? <div className="notice" style={{ marginBottom: 14 }}>{message}</div> : null}
      {error ? <p className="error-text" style={{ marginBottom: 14 }}>{error}</p> : null}

      {tab === "orders" ? (
        <section className="table-card">
          {data.orders.length === 0 ? (
            <p className="admin-empty">{t("admin.orders.empty")}</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>{t("admin.orders.number")}</th>
                  <th>{t("admin.orders.customer")}</th>
                  <th>{t("admin.orders.total")}</th>
                  <th>{t("admin.orders.status")}</th>
                  <th>{t("admin.orders.created")}</th>
                  <th>{t("admin.orders.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((order) => {
                  const next =
                    order.status === "paid"
                      ? "preparing"
                      : order.status === "preparing"
                        ? "ready"
                        : order.status === "ready"
                          ? "completed"
                          : undefined;
                  const canRefund =
                    Boolean(order.paidAt) &&
                    !order.refundTx &&
                    ["paid", "preparing", "ready", "completed"].includes(
                      order.status,
                    );
                  const canCancel = ["paid", "preparing", "ready"].includes(
                    order.status,
                  );
                  return (
                    <tr key={order.id}>
                      <td className="table__num">
                        <Link href={`/order/${order.id}`}>#{order.number}</Link>
                      </td>
                      <td>
                        <div>{order.customer.name}</div>
                        <div className="table__muted">{order.customer.phone}</div>
                      </td>
                      <td className="table__num">
                        {formatMoney(order.total, lang)}
                      </td>
                      <td>
                        <span className={`status-chip is-${order.status}`}>
                          {t(`order.status.${order.status}`)}
                        </span>
                      </td>
                      <td className="table__muted">
                        {formatDate(order.createdAt, lang)}
                      </td>
                      <td>
                        <div className="table__actions">
                          {next ? (
                            <button
                              className="btn btn--ink btn--small"
                              type="button"
                              disabled={busy === `status-${order.id}`}
                              onClick={() => setStatus(order, next)}
                            >
                              {t(`admin.action.${next}`)}
                            </button>
                          ) : null}
                          {canRefund ? (
                            <button
                              className="btn btn--ghost btn--small"
                              type="button"
                              disabled={busy === `refund-${order.id}`}
                              onClick={() => refund(order)}
                            >
                              {t("admin.action.refund")}
                            </button>
                          ) : null}
                          {canCancel ? (
                            <button
                              className="btn btn--ghost btn--small"
                              type="button"
                              disabled={busy === `status-${order.id}`}
                              onClick={() => setStatus(order, "cancelled")}
                            >
                              {t("admin.action.cancel")}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      ) : null}

      {tab === "club" ? (
        <>
          {data.chainDown ? (
            <div className="notice" style={{ marginBottom: 14 }}>
              {t("admin.chainDown")}
            </div>
          ) : null}
          {data.mandates.length === 0 ? (
            <div className="table-card">
              <p className="admin-empty">{t("admin.club.empty")}</p>
            </div>
          ) : (
            <div className="admin-grid">
              {data.mandates.map((entry) => {
                const remaining =
                  BigInt(entry.mandate.limitPerPeriod) -
                  BigInt(entry.mandate.spentInPeriod);
                return (
                  <article className="admin-card" key={entry.mandate.id}>
                    <div className="admin-card__head">
                      <div>
                        <div className="admin-card__title">
                          {entry.mandate.owner.slice(0, 12)}…
                          {entry.mandate.owner.slice(-4)}
                        </div>
                        <div className="admin-card__meta">
                          {t("admin.club.mandate")} {entry.mandate.id}
                        </div>
                      </div>
                      <span className="status-chip is-active">
                        {t("admin.club.active")}
                      </span>
                    </div>

                    <div className="admin-facts">
                      <div className="admin-fact">
                        <span>{t("admin.club.limit")}</span>
                        <strong>
                          {formatMoney(entry.mandate.limitPerPeriod, lang)}
                        </strong>
                      </div>
                      <div className="admin-fact">
                        <span>{t("admin.club.spent")}</span>
                        <strong>
                          {formatMoney(entry.mandate.spentInPeriod, lang)}
                        </strong>
                      </div>
                      <div className="admin-fact">
                        <span>{t("admin.club.remaining")}</span>
                        <strong>
                          {formatMoney(
                            (remaining > 0n ? remaining : 0n).toString(),
                            lang,
                          )}
                        </strong>
                      </div>
                      <div className="admin-fact">
                        <span>{t("admin.club.period")}</span>
                        <strong>
                          {formatPeriod(entry.mandate.periodSeconds, lang)}
                        </strong>
                      </div>
                      <div className="admin-fact">
                        <span>{t("admin.club.since")}</span>
                        <strong>
                          {formatDate(entry.mandate.createdAt, lang)}
                        </strong>
                      </div>
                      <div className="admin-fact">
                        <span>{t("admin.club.history")}</span>
                        <strong>{entry.mandate.chargeCount}</strong>
                      </div>
                    </div>

                    {entry.charges.length > 0 ? (
                      <div className="charge-list">
                        {entry.charges.slice(0, 4).map((item) => (
                          <div className="charge-row" key={item.orderId}>
                            <strong>{formatMoney(item.amount, lang)}</strong>
                            <span>{formatDate(item.chargedAt, lang)}</span>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <button
                      className="btn btn--ink btn--small"
                      type="button"
                      disabled={
                        remaining <= 0n || busy === `charge-${entry.mandate.id}`
                      }
                      onClick={() => charge(entry.mandate.id)}
                    >
                      {remaining <= 0n
                        ? t("admin.club.charged")
                        : t("admin.club.next")}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {tab === "webhooks" ? (
        <>
          {data.indexerDown ? (
            <div className="notice" style={{ marginBottom: 14 }}>
              {t("admin.webhooks.unavailable")}
            </div>
          ) : null}
          {data.hook ? (
            <section className="admin-card" style={{ marginBottom: 16 }}>
              <div className="admin-card__head">
                <div>
                  <div className="admin-card__title">
                    {t("admin.webhooks.endpoint")}
                  </div>
                  <div className="admin-card__meta">{data.hook.url}</div>
                </div>
                <button
                  className="btn btn--ghost btn--small"
                  type="button"
                  disabled={busy === "webhook-test"}
                  onClick={testHook}
                >
                  {t("admin.webhooks.test")}
                </button>
              </div>
              <div className="admin-facts">
                <div className="admin-fact">
                  <span>ID</span>
                  <strong className="mono-line">{data.hook.id}</strong>
                </div>
                <div className="admin-fact">
                  <span>{t("admin.webhooks.secret")}</span>
                  <strong className="mono-line">{data.hook.secretHint}</strong>
                </div>
                <div className="admin-fact" style={{ gridColumn: "1 / -1" }}>
                  <span>{t("admin.webhooks.events")}</span>
                  <strong className="mono-line">
                    {data.hook.events.join(" · ")}
                  </strong>
                </div>
              </div>
              <p className="admin-card__meta">{t("admin.webhooks.secretHint")}</p>
              <p className="admin-card__meta">{t("admin.webhooks.demoNote")}</p>
            </section>
          ) : null}

          <div className="admin-grid">
            <section className="admin-card">
              <div className="admin-card__head">
                <div className="admin-card__title">
                  {t("admin.webhooks.deliveries")}
                </div>
              </div>
              {data.deliveries.length === 0 ? (
                <p className="admin-empty">{t("admin.webhooks.empty")}</p>
              ) : (
                data.deliveries.map((delivery) => (
                  <div className="delivery-row" key={delivery.id}>
                    <div>
                      <div>{delivery.eventType}</div>
                      <div className="delivery-row__meta">
                        {formatDelivery(delivery.createdAt, lang)} ·{" "}
                        {delivery.id.slice(0, 12)}
                      </div>
                    </div>
                    <div
                      className={`delivery-row__status ${
                        delivery.status === "succeeded"
                          ? "is-ok"
                          : delivery.status === "failed"
                            ? "is-fail"
                            : ""
                      }`}
                    >
                      {delivery.status} · {delivery.attempts} · HTTP{" "}
                      {delivery.responseCode}
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="admin-card">
              <div className="admin-card__head">
                <div className="admin-card__title">
                  {t("admin.webhooks.received")}
                </div>
              </div>
              {data.localEvents.length === 0 ? (
                <p className="admin-empty">{t("admin.webhooks.empty")}</p>
              ) : (
                data.localEvents.map((event) => (
                  <div className="delivery-row" key={event.id}>
                    <div>
                      <div>{event.type}</div>
                      <div className="delivery-row__meta">
                        {event.id}
                        {event.orderId ? (
                          <>
                            {" · "}
                            <Link href={`/order/${event.orderId}`}>
                              {t("order.title")}
                            </Link>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <div className="delivery-row__status">
                      {formatDate(event.receivedAt, lang)}
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
