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

const steps = [
  ["01", "Ask & lock the price", "Choose a task, share the town and notes, and see a clear upfront estimate before committing."],
  ["02", "Match with a vetted agent", "We assign a screened local agent and share their photo and the languages they speak."],
  ["03", "Door code & check-in", "You or your family check the agent's 4-digit ID code at the door. The agent logs a start photo and checklist."],
  ["04", "Photo report & payment release", "Review finish photos and notes. Payment is released to the agent only after you confirm (or after 48h)."],
];

const guarantees = [
  ["ID", "Screened agents", "Agents go through an ID check, reference checks and an interview before their first job."],
  ["📷", "Start & finish photo proof", "Arrival photos, completed task checklists, and clear wrap-up notes sent to your phone."],
  ["🔒", "Payment held until confirmed", "You pay upfront to lock the booking, but the agent is paid only after you confirm completion or 48 hours pass with no issue."],
];

/** Hero photos, in the order they show. */
const heroSlides = ["cleaning", "caregiver", "delivery"];

export default function Home() {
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
            <div className="eyebrow">For Sri Lankans at home and abroad</div>
            <h1>Reliable local help, on demand.</h1>
            <p className="lead">
              Whether you live down the road or across the world, book vetted local agents for family check-ins, home care, property upkeep and paperwork, with a door-code check and photo proof on every visit.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#services">
                Request help or join waitlist ↗
              </a>
              <ReportButton className="btn btn-outline">See a sample visit report</ReportButton>
            </div>
            <div className="hero-badges">
              <span>
                <i aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z" /><path d="M8.8 12.2l2.2 2.2 4.2-4.4" /></svg>
                </i>
                Screened local agents
              </span>
              <span>
                <i aria-hidden="true">
                  <svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="2" /><path d="M9.5 7.5h.01M12 7.5h.01M14.5 7.5h.01M9.5 11h.01M12 11h.01M14.5 11h.01M9.5 14.5h.01M12 14.5h.01M14.5 14.5h.01" /></svg>
                </i>
                4-digit door ID code
              </span>
              <span>
                <i aria-hidden="true">
                  <svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /><path d="M14.5 14.5l1.5 1.5 3-3" /></svg>
                </i>
                Agent paid only after you confirm
              </span>
            </div>
          </div>

          {/* Side card: hidden for now (site.showHeroPromoCard). The spot is kept for future promotions. */}
          {site.showHeroPromoCard && (
            <div className="hero-visual" style={{ display: "flex" }}>
              <div className="floating-proof">
                <div className="proof-top">
                  <span className="badge-verified">● Visit Completed · Kandy</span>
                  <span className="proof-code">ID #4829</span>
                </div>
                <p>&quot;Amma visited, prescriptions collected from the pharmacy, and garden gate locked.&quot;</p>
                <ReportButton className="">See the full photo report →</ReportButton>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Urgent help strip */}
      <div className="urgent-bar">
        <div className="container urgent-inner">
          <div className="urgent-tag">
            <span className="pulse-dot" /> URGENT HELP PRIORITY
          </div>
          <div className="urgent-text">Parent not answering the phone · Hospital bystander · Family emergency or funeral support</div>
          <UrgentLink />
        </div>
      </div>

      {/* Services */}
      <section id="services">
        <div className="container">
          <div className="section-head explorer-head">
            <h2>What do you need help with?</h2>
          </div>
          <ServiceExplorer />
        </div>
      </section>

      {/* "Where we work" (CoverageStrip) is hidden for now: areas are managed in admin only. */}

      {/* How it works */}
      <section id="how" className="soft">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">Simple &amp; accountable</div>
            <h2>Four simple steps to help at your doorstep.</h2>
            <p className="lead">Every task follows a strict verification loop so neither you nor your family ever has to guess.</p>
          </div>
          <div className="steps-grid">
            {steps.map(([n, t, d]) => (
              <div key={n} className="step-card">
                <div className="step-num">{n}</div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Door-code safety */}
      <section id="trust">
        <div className="container split">
          <div>
            <div className="eyebrow">Confidence at the door</div>
            <h2>How your family knows the person at the gate is genuine.</h2>
            <p className="lead">
              Sending someone to your family home requires real safeguards—not vague promises. Before any visit, your loved ones receive a message with the agent&apos;s photo and a unique code.
            </p>
            <ul className="check-list">
              <li>
                <strong>Agent screening:</strong> ID check, references, and an interview before the first job.
              </li>
              <li>
                <strong>Doorstep Verification:</strong> Family asks for the 4-digit code from their welcome message before opening the gate.
              </li>
              <li>
                <strong>Photo proof:</strong> Start photo upon arrival, itemized checklist, and finish photos sent straight to you.
              </li>
              <li>
                <strong>Payment protection:</strong> Your payment is held and released to the agent only once the job is confirmed done.
              </li>
            </ul>
            <ReportButton className="btn btn-primary">Preview a complete visit report ↗</ReportButton>
          </div>
          <FamilyAlert />
        </div>
      </section>

      {/* Three guarantees */}
      <section className="dark">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow" style={{ color: "var(--gold-light)" }}>
              Built for peace of mind
            </div>
            <h2>Accountability at every step.</h2>
            <p className="lead">Designed for busy families, whether you are in Sri Lanka or across time zones.</p>
          </div>
          <div className="trust-grid">
            {guarantees.map(([icon, t, d]) => (
              <div key={t} className="trust-item">
                <div className="icon-box">{icon}</div>
                <h3>{t}</h3>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample prices */}
      <section id="pricing" className="soft">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">Transparent sample pricing</div>
            <h2>Know what to expect before you book.</h2>
            <p className="lead">Sample prices in Sri Lankan rupees (LKR), to be confirmed before booking opens. Pick your currency at the top of the page to see an estimate.</p>
          </div>
          <PriceCards />
          <p className="center muted" style={{ fontSize: "0.8rem", marginTop: 20 }}>
            Sample prices exclude third-party receipts (e.g., medicines, groceries, government stamp fees), which are billed at actuals with photo receipts.
          </p>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">Good to know</div>
            <h2>Common questions, answered.</h2>
          </div>
          <FaqList />
        </div>
      </section>

      {/* Request / early access */}
      <section id="request" className="soft">
        <div className="container split" style={{ alignItems: "start" }}>
          <div>
            <div className="eyebrow">Get started</div>
            <h2>Tell us what needs taking care of.</h2>
            <p className="lead">
              Whether you have an immediate task or want early access when booking opens in your area, share a few details and our team will get back to you as soon as we can.
            </p>
            <RequestSignIn />
            <div className="req-side-box">
              <strong style={{ display: "block", marginBottom: 4 }}>Want to earn as a Hands Beyond agent?</strong>
              <span className="muted" style={{ fontSize: "0.9rem" }}>
                We are looking for reliable local agents.{" "}
              </span>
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
          mainEntity: homeFaqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
    </div>
  );
}
