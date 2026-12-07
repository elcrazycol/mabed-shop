"use client";

import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

import { useT } from "./Providers";
import { ArrowIcon } from "./CartDrawer";

export function ClubClient({
  web,
  uri,
  members,
}: {
  web?: string;
  uri?: string;
  members: number;
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!web) return;
    try {
      await navigator.clipboard.writeText(web);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked; the link itself stays visible.
    }
  };

  return (
    <>
      <section className="club-hero">
        <div className="club-hero__copy">
          <span className="eyebrow">{t("club.bannerTitle")}</span>
          <h1>{t("club.title")}</h1>
          <p className="club-hero__lead">{t("club.lead")}</p>

          <div className="club-price">
            <strong>{t("club.price")}</strong>
            <span>{t("club.perMonth")}</span>
          </div>

          {web ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <a
                className="btn btn--ink"
                href={web}
                target="_blank"
                rel="noreferrer"
              >
                {t("club.cta")}
                <ArrowIcon />
              </a>
              <button className="btn btn--ghost" type="button" onClick={copy}>
                {copied ? t("club.copied") : t("club.copy")}
              </button>
            </div>
          ) : (
            <p className="error-text">{t("club.offline")}</p>
          )}

          <div className="club-members">
            <strong>{members}</strong>
            <span>{t("club.members")}</span>
          </div>
        </div>

        <aside className="club-qr">
          {uri ? (
            <>
              <QRCodeSVG
                value={web ?? uri}
                size={180}
                bgColor="#fffaf0"
                fgColor="#171310"
                level="M"
                marginSize={0}
              />
              <p>{t("club.qrHint")}</p>
            </>
          ) : (
            <p>{t("club.offline")}</p>
          )}
        </aside>
      </section>

      <section className="club-section">
        <h2>{t("club.perksTitle")}</h2>
        <div className="perks">
          <article className="perk">
            <span className="perk__icon">01</span>
            <h3>{t("club.perk1")}</h3>
            <p>{t("club.perk1Sub")}</p>
          </article>
          <article className="perk">
            <span className="perk__icon">10%</span>
            <h3>{t("club.perk2")}</h3>
            <p>{t("club.perk2Sub")}</p>
          </article>
          <article className="perk">
            <span className="perk__icon">★</span>
            <h3>{t("club.perk3")}</h3>
            <p>{t("club.perk3Sub")}</p>
          </article>
        </div>
      </section>

      <section className="club-section">
        <h2>{t("club.howTitle")}</h2>
        <div className="club-steps">
          {[1, 2, 3].map((step) => (
            <article className="club-step" key={step}>
              <h3>{t(`club.step${step}`)}</h3>
              <p>{t(`club.step${step}Sub`)}</p>
            </article>
          ))}
        </div>
        <p className="club-note">{t("club.demoNote")}</p>
      </section>
    </>
  );
}
