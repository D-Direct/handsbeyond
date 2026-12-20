import { site } from "@/config/site";
import { ReportButton } from "@/components/hb/ReportButton";
import { UrgentLink } from "@/components/hb/UrgentLink";
import { ServiceExplorer } from "@/components/hb/ServiceExplorer";
import { FamilyAlert } from "@/components/hb/FamilyAlert";
import { PriceCards } from "@/components/hb/PriceCards";
import { FaqList } from "@/components/hb/FaqList";
import { homeFaqs } from "@/data/homeFaqs";
import { RequestForm } from "@/components/hb/RequestForm";
import { RequestSignIn } from "@/components/hb/RequestSignIn";
import { AgentApplyLink } from "@/components/hb/AgentApplyLink";
import { JsonLd } from "@/components/JsonLd";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";
import type { TextKey } from "@/i18n/format";

const steps: [string, TextKey, TextKey][] = [
  ["01", "home_page.001", "home_page.002"],
  ["02", "home_page.003", "home_page.004"],
  ["03", "home_page.005", "home_page.006"],
  ["04", "home_page.007", "home_page.008"],
];

const guarantees: [string, TextKey, TextKey][] = [
  ["ID", "home_page.009", "home_page.010"],
  ["📷", "home_page.011", "home_page.012"],
  ["🔒", "home_page.013", "home_page.014"],
];

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/", { title: t("app_layout.001"), description: t("config_site.003"), absoluteTitle: true });
}

/** Hero photos, in the order they show. */
const heroSlides = ["cleaning", "caregiver", "delivery"];

export default function Home({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const faqs = homeFaqs(t);
  return (
    <div className="hb" id="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-photo" aria-hidden="true">
          {/* Slow crossfade between three photos (CSS only, in hb.css). The first loads first; motion stops for reduced-motion users. */}
          {heroSlides.map((name, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- static site: plain responsive image
            <img
              key={name}
              className={`hero-slide hero-slide-${i + 1}`}
              src={`/images/hero-${name}.webp`}
              srcSet={`/images/hero-${name}-960.webp 960w, /images/hero-${name}.webp 1536w, /images/hero-${name}-full.webp 1672w`}
              sizes="(max-width: 960px) 100vw, 62vw"
              alt=""
              fetchPriority={i === 0 ? "high" : "low"}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
            />
          ))}
        </div>
        <div className="container hero-grid">
          <div>
            <div className="eyebrow">{t("home_page.015")}</div>
            <h1>{t("home_page.016")}</h1>
            <p className="lead">{t("home_page.017")}</p>
            <div className="hero-actions">
              {t.rich("home_page.018", { a: (c) => <a className="btn btn-primary" href="#services">{c}</a> })}
              <ReportButton className="btn btn-outline">{t("home_page.019")}</ReportButton>
            </div>
            <div className="hero-badges">
              <span>
                <i aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z" /><path d="M8.8 12.2l2.2 2.2 4.2-4.4" /></svg>
                </i>
                {t("home_page.020")}
              </span>
              <span>
                <i aria-hidden="true">
                  <svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="2" /><path d="M9.5 7.5h.01M12 7.5h.01M14.5 7.5h.01M9.5 11h.01M12 11h.01M14.5 11h.01M9.5 14.5h.01M12 14.5h.01M14.5 14.5h.01" /></svg>
                </i>
                {t("home_page.021")}
              </span>
              <span>
                <i aria-hidden="true">
                  <svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /><path d="M14.5 14.5l1.5 1.5 3-3" /></svg>
                </i>
                {t("home_page.022")}
              </span>
            </div>
          </div>

          {/* Side card: hidden for now (site.showHeroPromoCard). The spot is kept for future promotions. */}
          {site.showHeroPromoCard && (
            <div className="hero-visual" style={{ display: "flex" }}>
              <div className="floating-proof">
                <div className="proof-top">
                  {t.rich("home_page.023", { span: (c, i) => <span className={i === 0 ? "badge-verified" : "proof-code"}>{c}</span> })}
                </div>
                <p>{t("home_page.024")}</p>
                <ReportButton className="">{t("home_page.025")}</ReportButton>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Urgent help strip */}
      <div className="urgent-bar">
        <div className="container urgent-inner">
          <div className="urgent-tag">
            <span className="pulse-dot" /> {t("home_page.026")}
          </div>
          <div className="urgent-text">{t("home_page.027")}</div>
          <UrgentLink />
        </div>
      </div>

      {/* Services */}
      <section id="services">
        <div className="container">
          <div className="section-head explorer-head">
            <h2>{t("home_page.028")}</h2>
          </div>
          <ServiceExplorer />
        </div>
      </section>

      {/* "Where we work" (CoverageStrip) is hidden for now: areas are managed in admin only. */}

      {/* How it works */}
      <section id="how" className="soft">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">{t("home_page.029")}</div>
            <h2>{t("home_page.030")}</h2>
            <p className="lead">{t("home_page.031")}</p>
          </div>
          <div className="steps-grid">
            {steps.map(([n, h, d]) => (
              <div key={n} className="step-card">
                <div className="step-num">{n}</div>
                <h3>{t(h)}</h3>
                <p>{t(d)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Door-code safety */}
      <section id="trust">
        <div className="container split">
          <div>
            <div className="eyebrow">{t("home_page.032")}</div>
            <h2>{t("home_page.033")}</h2>
            <p className="lead">{t("home_page.034")}</p>
            <ul className="check-list">
              {(["home_page.035", "home_page.036", "home_page.037", "home_page.038"] as const).map((k) => (
                <li key={k}>{t.rich(k)}</li>
              ))}
            </ul>
            <ReportButton className="btn btn-primary">{t("home_page.039")}</ReportButton>
          </div>
          <FamilyAlert lang={lang} />
        </div>
      </section>

      {/* Three guarantees */}
      <section className="dark">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow" style={{ color: "var(--gold-light)" }}>
              {t("home_page.040")}
            </div>
            <h2>{t("home_page.041")}</h2>
            <p className="lead">{t("home_page.042")}</p>
          </div>
          <div className="trust-grid">
            {guarantees.map(([icon, h, d]) => (
              <div key={h} className="trust-item">
                <div className="icon-box">{icon}</div>
                <h3>{t(h)}</h3>
                <p className="muted">{t(d)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample prices */}
      <section id="pricing" className="soft">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">{t("home_page.043")}</div>
            <h2>{t("home_page.044")}</h2>
            <p className="lead">{t("home_page.045")}</p>
          </div>
          <PriceCards />
          <div className="center" style={{ marginTop: 22 }}>
            <ReportButton className="btn btn-outline">{t("home_page.019")}</ReportButton>
          </div>
          <p className="center muted" style={{ fontSize: "0.8rem", marginTop: 20 }}>
            {t("home_page.046")}
          </p>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">{t("home_page.047")}</div>
            <h2>{t("home_page.048")}</h2>
          </div>
          <FaqList faqs={faqs} />
        </div>
      </section>

      {/* Request / early access */}
      <section id="request" className="soft">
        <div className="container split" style={{ alignItems: "start" }}>
          <div>
            <div className="eyebrow">{t("home_page.049")}</div>
            <h2>{t("home_page.050")}</h2>
            <p className="lead">{t("home_page.051")}</p>
            <RequestSignIn />
            <div className="req-side-box">
              {t.rich("home_page.052", {
                strong: (c) => <strong style={{ display: "block", marginBottom: 4 }}>{c}</strong>,
                span: (c) => (
                  <span className="muted" style={{ fontSize: "0.9rem" }}>
                    {c}{" "}
                  </span>
                ),
              })}
              <AgentApplyLink />
            </div>
          </div>
          <RequestForm />
        </div>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
    </div>
  );
}
