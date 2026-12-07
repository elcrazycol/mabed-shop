import Image from "next/image";
import Link from "next/link";

import { Menu } from "@/components/Menu";
import { t } from "@/lib/i18n";
import { MENU } from "@/lib/menu";
import { getLang } from "@/lib/server-lang";

export default async function Home() {
  const lang = await getLang();
  const hero = MENU.find((item) => item.id === "combo-duo")!;
  const ticker = [
    "Smash burgers",
    "Stone pizza",
    "Crispy chicken",
    "Ice cold cola",
    "Open late",
  ];

  return (
    <main className="page home">
      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow hero__eyebrow">
            <span className="live-dot" aria-hidden="true" />
            {t(lang, "hero.eyebrow")}
          </span>

          <h1 className="hero__title">{t(lang, "hero.title")}</h1>

          <p className="hero__lead">{t(lang, "hero.lead")}</p>

          <div className="hero__actions">
            <a className="btn btn--ink" href="#menu">
              {t(lang, "hero.cta")}
              <ArrowIcon />
            </a>
            <Link className="btn btn--ghost" href="/club">
              {t(lang, "hero.club")}
            </Link>
          </div>

          <dl className="hero__stats">
            <div>
              <dt>{t(lang, "hero.stat1")}</dt>
              <dd>{t(lang, "hero.stat1Label")}</dd>
            </div>
            <div>
              <dt>{t(lang, "hero.stat2")}</dt>
              <dd>{t(lang, "hero.stat2Label")}</dd>
            </div>
            <div>
              <dt>{t(lang, "hero.stat3")}</dt>
              <dd>{t(lang, "hero.stat3Label")}</dd>
            </div>
          </dl>
        </div>

        <div className="hero__visual">
          <span className="hero__disc" aria-hidden="true" />
          <div className="hero__photo">
            <Image
              src={hero.image}
              alt={hero.name[lang]}
              width={1100}
              height={1300}
              priority
              sizes="(max-width: 900px) 92vw, 44vw"
            />
          </div>
          <div className="hero__ticket">
            <span className="hero__ticketLabel">{t(lang, "hero.note")}</span>
            <span className="hero__ticketValue">MBD</span>
            <span className="hero__ticketSub">{t(lang, "hero.noteSub")}</span>
          </div>
          <span className="hero__stamp" aria-hidden="true">
            {t(lang, "home.instant")}
          </span>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker__track">
          {[...ticker, ...ticker].map((word, index) => (
            <span key={`${word}-${index}`}>
              {word}
              <i />
            </span>
          ))}
        </div>
      </div>

      <section className="home-menu" id="menu">
        <header className="section-head">
          <span className="eyebrow">01 — {t(lang, "nav.menu")}</span>
          <h2>{t(lang, "menu.title")}</h2>
          <p>{t(lang, "menu.lead")}</p>
        </header>

        <Menu />
      </section>

      <section className="club-banner">
        <div className="club-banner__copy">
          <span className="eyebrow">{t(lang, "club.bannerTitle")}</span>
          <h2>{t(lang, "club.price")}</h2>
          <p>{t(lang, "club.bannerLead")}</p>
          <Link className="btn btn--ink" href="/club">
            {t(lang, "club.bannerCta")}
            <ArrowIcon />
          </Link>
        </div>
        <div className="club-banner__art" aria-hidden="true">
          <span>39</span>
          <span>MBD</span>
          <span className="club-banner__star">✳</span>
        </div>
      </section>

      <section className="how">
        <header className="section-head">
          <span className="eyebrow">02 — Mabed</span>
          <h2>{t(lang, "home.howTitle")}</h2>
        </header>
        <div className="how__grid">
          {[1, 2, 3].map((step) => (
            <article className="how__step" key={step}>
              <span className="how__number">0{step}</span>
              <h3>{t(lang, `home.how${step}`)}</h3>
              <p>{t(lang, `home.how${step}Sub`)}</p>
            </article>
          ))}
        </div>
        <div className="how__note">
          <span className="live-dot" aria-hidden="true" />
          <strong>{t(lang, "home.instant")}</strong>
          <span>{t(lang, "home.instantSub")}</span>
        </div>
      </section>
    </main>
  );
}

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8h10M9 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
