"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { site } from "@/config/site";
import { db } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { EstimateNote, PriceEstimate } from "@/components/Currency";
import { useT } from "@/i18n/client";
import type { TextKey, Translator } from "@/i18n/format";

/**
 * The customer's view of one request (/account/job/?id=…): where it is,
 * who the agent is, answers the agent needs (price, extra budget), the
 * visit report, and confirm / rate / cancel. Database rules and functions:
 * supabase/customer_job.sql.
 */

type Status =
  | "requested"
  | "offered"
  | "awaiting_customer"
  | "confirmed"
  | "on_the_way"
  | "in_progress"
  | "done"
  | "closed"
  | "disputed"
  | "cancelled"
  | "no_agent_found";

type Booking = {
  id: string;
  reference: string;
  status: Status;
  scheduled_start: string;
  is_urgent: boolean;
  notes: string | null;
  agent_id: string | null;
  done_at: string | null;
  closed_at: string | null;
  cancelled_reason: string | null;
  customer_id: string;
  tasks: { name_en: string } | null;
  receiving_parties: { full_name: string } | null;
  places: { label: string; address_line: string } | null;
};
type Offer = { id: string; response: string; proposed_amount: number | null; reason: string | null; accepted_by_customer: boolean | null; responded_at: string | null };
type Budget = { id: string; amount: number; note: string; photo_path: string | null; status: "waiting" | "approved" | "declined"; created_at: string };
type Event = { id: number; event: string; note: string | null; created_at: string };
type Report = { notes: string | null; started_at: string | null; finished_at: string | null };
type Photo = { id: string; kind: string; file_path: string; taken_at: string };
type Receipt = { id: string; amount: number; shop_name: string | null; photo_path: string };
type Agent = { full_name: string; languages: string[]; tier: number; rating_avg: number | null; rating_count: number; member_since: string | null };
type Review = { stars: number; comment: string | null };

type Job = {
  booking: Booking;
  offers: Offer[];
  budgets: Budget[];
  events: Event[];
  report: Report | null;
  photos: Photo[];
  receipts: Receipt[];
  code: string | null;
  agent: Agent | null;
  review: Review | null;
  urls: Record<string, string>;
};

const statusText: Record<Status, [TextKey, TextKey]> = {
  requested: ["components_hb_accountview.001", "components_hb_jobview.001"],
  offered: ["components_hb_accountview.002", "components_hb_jobview.002"],
  awaiting_customer: ["components_hb_accountview.003", "components_hb_jobview.003"],
  confirmed: ["components_hb_jobview.004", "components_hb_jobview.005"],
  on_the_way: ["components_hb_accountview.005", "components_hb_jobview.006"],
  in_progress: ["components_hb_jobview.007", "components_hb_jobview.008"],
  done: ["components_hb_jobview.009", "components_hb_jobview.010"],
  closed: ["components_hb_accountview.008", "components_hb_jobview.011"],
  disputed: ["components_hb_accountview.009", "components_hb_jobview.012"],
  cancelled: ["components_hb_accountview.010", "components_hb_jobview.013"],
  no_agent_found: ["components_hb_accountview.011", "components_hb_jobview.014"],
};

const steps: TextKey[] = ["components_hb_jobview.015", "components_hb_jobview.004", "components_hb_jobview.016", "components_hb_accountview.007"];
const stepOf: Partial<Record<Status, number>> = {
  requested: 0,
  offered: 0,
  awaiting_customer: 0,
  confirmed: 1,
  on_the_way: 2,
  in_progress: 2,
  done: 3,
  closed: 3,
  disputed: 3,
};

const eventText: Record<string, TextKey> = {
  on_my_way: "components_hb_accountview.005",
  arrived: "components_hb_jobview.017",
  started: "components_hb_jobview.018",
  nobody_home: "components_hb_jobview.019",
  sos: "components_hb_jobview.020",
  finished: "components_hb_jobview.021",
};

const canCancel: Status[] = ["requested", "offered", "awaiting_customer", "confirmed"];
const showCode: Status[] = ["confirmed", "on_the_way", "in_progress"];

const money = (n: number | null | undefined) => `${site.currency} ${Number(n ?? 0).toLocaleString("en", { maximumFractionDigits: 2 })}`;
const whenIn = (t: Translator) => (iso: string | null | undefined) =>
  iso ? t.date(iso, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
const langName: Record<string, TextKey> = { en: "components_hb_jobview.022", si: "components_hb_jobview.023", ta: "components_hb_jobview.024" };

async function loadJob(id: string): Promise<Job | null> {
  const c = db();
  const { data: booking } = await c
    .from("bookings")
    .select("id, reference, status, scheduled_start, is_urgent, notes, agent_id, done_at, closed_at, cancelled_reason, customer_id, tasks(name_en), receiving_parties(full_name), places(label, address_line)")
    .eq("id", id)
    .maybeSingle();
  if (!booking) return null;
  const [offers, budgets, events, report, photos, receipts, code, agent, review] = await Promise.all([
    c.from("booking_offers").select("id, response, proposed_amount, reason, accepted_by_customer, responded_at").eq("booking_id", id),
    c.from("budget_requests").select("id, amount, note, photo_path, status, created_at").eq("booking_id", id).order("created_at"),
    c.from("booking_events").select("id, event, note, created_at").eq("booking_id", id).order("created_at"),
    c.from("visit_reports").select("notes, started_at, finished_at").eq("booking_id", id).maybeSingle(),
    c.from("booking_photos").select("id, kind, file_path, taken_at").eq("booking_id", id).order("taken_at"),
    c.from("receipts").select("id, amount, shop_name, photo_path").eq("booking_id", id).order("created_at"),
    c.from("booking_secrets").select("door_code").eq("booking_id", id).maybeSingle(),
    (booking as { agent_id: string | null }).agent_id ? c.rpc("customer_job_agent", { p_booking: id }) : Promise.resolve({ data: null }),
    c.from("reviews").select("stars, comment").eq("booking_id", id).maybeSingle(),
  ]);

  const job: Job = {
    booking: booking as unknown as Booking,
    offers: (offers.data as Offer[]) ?? [],
    budgets: (budgets.data as Budget[]) ?? [],
    events: (events.data as Event[]) ?? [],
    report: (report.data as Report) ?? null,
    photos: ((photos.data as Photo[]) ?? []).filter((p) => p.kind !== "receipt"),
    receipts: (receipts.data as Receipt[]) ?? [],
    code: (code.data as { door_code: string } | null)?.door_code ?? null,
    agent: ((agent.data as Agent[] | null) ?? [])[0] ?? null,
    review: (review.data as Review) ?? null,
    urls: {},
  };

  // Photos are private: get short-lived links to show them.
  const paths = [...job.photos.map((p) => p.file_path), ...job.receipts.map((r) => r.photo_path), ...job.budgets.map((b) => b.photo_path)].filter((p): p is string => !!p);
  if (paths.length) {
    const { data } = await c.storage.from("job-photos").createSignedUrls(paths, 3600);
    for (const s of data ?? []) if (s.path && s.signedUrl) job.urls[s.path] = s.signedUrl;
  }
  return job;
}

export function JobView() {
  const t = useT();
  const when = whenIn(t);
  const { ready, customer } = useAuth();
  const [id, setId] = useState<string | null | undefined>(undefined);
  const [job, setJob] = useState<Job | null | undefined>(undefined);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setId(new URLSearchParams(window.location.search).get("id")), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const reload = useCallback(async () => {
    if (id) setJob(await loadJob(id));
  }, [id]);

  useEffect(() => {
    if (!customer || !id) return;
    let live = true;
    loadJob(id).then((j) => live && setJob(j));
    return () => {
      live = false;
    };
  }, [customer, id]);

  /** Runs a database action, then reloads the page's data. */
  const act = async (fn: () => PromiseLike<{ error: { message: string } | null }>, done: string) => {
    setErr("");
    setMsg("");
    const { error } = await fn();
    if (error) {
      setErr(/already|no longer/i.test(error.message) ? error.message : t("components_hb_jobview.025"));
      return false;
    }
    setMsg(done);
    await reload();
    return true;
  };

  if (!ready || id === undefined) return <p className="muted">{t("components_hb_accountview.019")}</p>;
  if (!customer) return <SignInFirst />;
  if (id && job === undefined) return <p className="muted">{t("components_hb_accountview.019")}</p>;
  if (!job)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>{t("components_hb_jobview.027")}</p>
        {t.rich("components_hb_jobview.026", {
          Link: (c) => (
            <Link className="btn btn-primary" href={t.href("/account/")}>
              {c}
            </Link>
          ),
        })}
      </div>
    );

  const b = job.booking;
  const [titleKey, leadKey] = statusText[b.status] ?? [null, null];
  const title = titleKey ? t(titleKey) : b.status;
  const lead = leadKey ? t(leadKey) : "";
  const step = stepOf[b.status];
  const prices = job.offers.filter((o) => (o.response === "counter_offer" || o.response === "quote") && o.accepted_by_customer === null);
  const waitingBudget = job.budgets.filter((r) => r.status === "waiting");
  const who = b.receiving_parties?.full_name;

  return (
    <div className="job">
      {t.rich("components_hb_jobview.028", {
        Link: (c) => (
          <Link className="job-back" href={t.href("/account/")}>
            {c}
          </Link>
        ),
      })}
      <div className="job-head">
        <div>
          <h1 className="fp-title">{b.tasks?.name_en ?? t("account_job.001")}</h1>
          <p className="fp-sub">
            {b.reference} · {when(b.scheduled_start)}
            {who ? ` ${t("components_hb_jobview.029", { who })}` : ""}
            {b.places ? ` ${t("extra_job.at", { place: b.places.label })}` : ""}
          </p>
        </div>
        <span className={`fp-tag${["awaiting_customer", "done", "disputed", "cancelled", "no_agent_found"].includes(b.status) ? " warn" : ""}`}>{title}</span>
      </div>

      {step !== undefined && (
        <ol className="job-steps" aria-label={t("components_hb_jobview.030")}>
          {steps.map((s, i) => (
            <li key={s} className={i < step || b.status === "closed" ? "done" : i === step ? "now" : ""}>
              <span aria-hidden="true">{i < step || b.status === "closed" ? "✓" : i + 1}</span>
              {t(s)}
            </li>
          ))}
        </ol>
      )}
      <p className="job-lead">{lead}</p>
      {b.status === "cancelled" && b.cancelled_reason && <p className="fp-sub">{t("extra_job.reason", { reason: b.cancelled_reason })}</p>}

      {(msg || err) && (
        <p className={err ? "fp-err" : "fp-msg"} role={err ? "alert" : "status"}>
          {err || msg}
        </p>
      )}

      {/* Things waiting for the customer come first. */}
      {b.status === "awaiting_customer" &&
        prices.map((o) => (
          <section key={o.id} className="form-card acct-card job-card job-ask">
            <h2 className="acct-h">{t("components_hb_jobview.031")}</h2>
            <p className="job-amount">{money(o.proposed_amount)} <PriceEstimate lkr={o.proposed_amount} className="muted" /></p>
            <EstimateNote className="fp-sub" />
            {o.reason && <p className="job-quote">&ldquo;{o.reason}&rdquo;</p>}
            <p className="fp-sub">{t("components_hb_jobview.032")}</p>
            <div className="job-actions">
              <Busy className="btn btn-primary btn-sm" onClick={() => act(() => db().rpc("customer_reply_price", { p_offer: o.id, p_accept: true }), t("extra_job.price_accepted"))}>
                {t("components_hb_jobview.033", { amount: money(o.proposed_amount) })}
              </Busy>
              <Busy className="btn btn-outline btn-sm" onClick={() => act(() => db().rpc("customer_reply_price", { p_offer: o.id, p_accept: false }), t("extra_job.price_declined"))}>
                {t("components_hb_jobview.034")}
              </Busy>
            </div>
          </section>
        ))}

      {waitingBudget.map((r) => (
        <section key={r.id} className="form-card acct-card job-card job-ask">
          <h2 className="acct-h">{t("components_hb_jobview.035")}</h2>
          <p className="job-amount">{money(r.amount)} <PriceEstimate lkr={r.amount} className="muted" /></p>
          <EstimateNote className="fp-sub" />
          <p className="job-quote">&ldquo;{r.note}&rdquo;</p>
          {r.photo_path && job.urls[r.photo_path] && <Thumb url={job.urls[r.photo_path]} alt={t("components_hb_jobview.036")} />}
          <p className="fp-sub">{t("components_hb_jobview.037", { when: when(r.created_at) })}</p>
          <div className="job-actions">
            <Busy className="btn btn-primary btn-sm" onClick={() => act(() => db().rpc("customer_decide_budget", { p_request: r.id, p_approve: true }), t("extra_job.budget_approved"))}>
              {t("components_hb_jobview.038", { amount: money(r.amount) })}
            </Busy>
            <Busy className="btn btn-outline btn-sm" onClick={() => act(() => db().rpc("customer_decide_budget", { p_request: r.id, p_approve: false }), t("extra_job.budget_declined"))}>
              {t("components_hb_jobview.034")}
            </Busy>
          </div>
        </section>
      ))}

      {b.status === "done" && <ConfirmCard booking={b} act={act} />}

      {b.status === "closed" && b.agent_id && !job.review && <ReviewCard booking={b} act={act} />}

      <div className="job-grid">
        <div className="job-col">
          {job.agent && (
            <section className="form-card acct-card job-card">
              <h2 className="acct-h">{t("components_hb_jobview.039")}</h2>
              <div className="job-agent">
                <span className="fp-av">{job.agent.full_name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")}</span>
                <div>
                  <b>{job.agent.full_name}</b>
                  <span className="fp-sub">
                    {job.agent.languages.map((l) => (langName[l] ? t(langName[l]) : l)).join(", ")}
                    {job.agent.rating_count ? ` · ★ ${Number(job.agent.rating_avg).toFixed(1)} (${job.agent.rating_count})` : ` ${t("components_hb_jobview.040")}`}
                  </span>
                  {job.agent.member_since && (
                    <span className="fp-sub">
                      {t("components_hb_jobview.041")}
                      {` ${t("components_hb_jobview.042", { since: t.date(job.agent.member_since, { month: "short", year: "numeric" }) })}`}
                    </span>
                  )}
                </div>
              </div>
            </section>
          )}

          {job.code && showCode.includes(b.status) && (
            <section className="form-card acct-card job-card">
              <h2 className="acct-h">{t("components_hb_jobview.043")}</h2>
              <p className="job-code">{job.code}</p>
              <p className="fp-sub">
                {who ? `${t("components_hb_jobview.045", { who })} ` : ""}
                {t("components_hb_jobview.044")}
              </p>
            </section>
          )}

          <section className="form-card acct-card job-card">
            <h2 className="acct-h">{t("components_hb_jobview.046")}</h2>
            <dl className="job-dl">
              <dt>{t("components_hb_jobview.047")}</dt>
              <dd>
                {t.rich("components_hb_jobview.048", { span: (c) => <span className="fp-sub">{c}</span> }, { when: when(b.scheduled_start) })}
                {b.is_urgent && <span className="fp-tag warn"> {t("components_hb_accountview.041")}</span>}
              </dd>
              {who && (
                <>
                  <dt>{t("components_hb_jobview.049")}</dt>
                  <dd>{who}</dd>
                </>
              )}
              {b.places && (
                <>
                  <dt>{t("components_hb_jobview.050")}</dt>
                  <dd>
                    {b.places.label}
                    <span className="fp-sub"> · {b.places.address_line}</span>
                  </dd>
                </>
              )}
              {b.notes && (
                <>
                  <dt>{t("components_hb_jobview.051")}</dt>
                  <dd>{b.notes}</dd>
                </>
              )}
            </dl>
          </section>

          {canCancel.includes(b.status) && <CancelCard booking={b} act={act} />}
        </div>

        <div className="job-col">
          <section className="form-card acct-card job-card">
            <h2 className="acct-h">{t("components_hb_jobview.052")}</h2>
            {job.events.length === 0 ? (
              <p className="muted">{t("components_hb_jobview.053")}</p>
            ) : (
              <ul className="job-events">
                {job.events.map((e) => (
                  <li key={e.id} className={e.event === "sos" || e.event === "nobody_home" ? "warn" : ""}>
                    <b>{eventText[e.event] ? t(eventText[e.event]) : e.event}</b> <span className="fp-sub">{when(e.created_at)}</span>
                    {e.note && <span className="fp-sub job-note">{e.note}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {(job.report?.notes || job.photos.length > 0 || job.receipts.length > 0) && (
            <section className="form-card acct-card job-card">
              <h2 className="acct-h">{t("components_hb_jobview.054")}</h2>
              {job.report?.notes && <p className="job-report">{job.report.notes}</p>}
              {job.photos.length > 0 && (
                <div className="job-photos">
                  {job.photos.map((p) => job.urls[p.file_path] && <Thumb key={p.id} url={job.urls[p.file_path]} alt={t("extra_job.photo_alt", { kind: p.kind === "start" ? t("components_hb_jobview.055") : p.kind === "finish" ? t("components_hb_jobview.056") : t("extra_job.visit"), when: when(p.taken_at) })} label={p.kind === "start" ? t("components_hb_jobview.055") : p.kind === "finish" ? t("components_hb_jobview.056") : ""} />)}
                </div>
              )}
              {job.receipts.length > 0 && (
                <>
                  <h3 className="job-h3">{t("components_hb_jobview.057")}</h3>
                  <ul className="job-receipts">
                    {job.receipts.map((r) => (
                      <li key={r.id}>
                        {job.urls[r.photo_path] ? (
                          <a href={job.urls[r.photo_path]} target="_blank" rel="noreferrer">
                            {r.shop_name || t("components_hb_jobview.058")}
                          </a>
                        ) : (
                          r.shop_name || t("components_hb_jobview.058")
                        )}
                        <span>{money(r.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}

          {job.budgets.some((r) => r.status !== "waiting") && (
            <section className="form-card acct-card job-card">
              <h2 className="acct-h">{t("components_hb_jobview.059")}</h2>
              <ul className="job-receipts">
                {job.budgets
                  .filter((r) => r.status !== "waiting")
                  .map((r) => (
                    <li key={r.id}>
                      <span>
                        {r.note} <span className="fp-sub">· {r.status === "approved" ? t("components_hb_jobview.060") : t("components_hb_jobview.061")}</span>
                      </span>
                      <span>{money(r.amount)}</span>
                    </li>
                  ))}
              </ul>
            </section>
          )}

          {job.review && (
            <section className="form-card acct-card job-card">
              <h2 className="acct-h">{t("components_hb_jobview.062")}</h2>
              <p className="job-stars" aria-label={t("components_hb_jobview.063", { stars: job.review.stars })}>
                {"★".repeat(job.review.stars)}
                <span>{"★".repeat(5 - job.review.stars)}</span>
              </p>
              {job.review.comment && <p className="job-quote">&ldquo;{job.review.comment}&rdquo;</p>}
            </section>
          )}

          <p className="acct-small job-help">
            {t.rich(
              "components_hb_jobview.064",
              { a: (c) => <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Request ${b.reference}`)}`}>{c}</a> },
              { email: site.email, reference: b.reference },
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

type Act = (fn: () => PromiseLike<{ error: { message: string } | null }>, done: string) => Promise<boolean>;

function SignInFirst() {
  const t = useT();
  const back = typeof window === "undefined" ? t.href("/account/") : window.location.pathname + window.location.search;
  return (
    <div className="form-card acct-card">
      <p style={{ marginTop: 0 }}>{t("components_hb_jobview.066")}</p>
      {t.rich("components_hb_jobview.065", {
        Link: (c) => (
          <Link className="btn btn-primary" href={t.href(`/sign-in/?next=${encodeURIComponent(back)}`)}>
            {c}
          </Link>
        ),
      })}
    </div>
  );
}

/** A button that shows it's working while its action runs. */
function Busy({ onClick, className, children }: { onClick: () => Promise<unknown>; className: string; children: React.ReactNode }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onClick();
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? t("components_hb_accountview.033") : children}
    </button>
  );
}

function Thumb({ url, alt, label }: { url: string; alt: string; label?: string }) {
  return (
    <a className="job-thumb" href={url} target="_blank" rel="noreferrer">
      {/* Signed links to private photos: plain <img> (static site, no image service). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} loading="lazy" />
      {label && <span>{label}</span>}
    </a>
  );
}

/** Visit done: confirm it (closes the request) or say something isn't right. */
function ConfirmCard({ booking, act }: { booking: Booking; act: Act }) {
  const t = useT();
  const [problem, setProblem] = useState(false);
  const [text, setText] = useState("");
  return (
    <section className="form-card acct-card job-card job-ask">
      <h2 className="acct-h">{t("components_hb_jobview.067")}</h2>
      {!problem ? (
        <>
          <p className="fp-sub">{t("components_hb_jobview.068")}</p>
          <div className="job-actions">
            <Busy className="btn btn-primary btn-sm" onClick={() => act(() => db().rpc("set_booking_status", { p_booking: booking.id, p_to: "closed", p_reason: "Customer confirmed" }), t("extra_job.closed"))}>
              {t("components_hb_jobview.069")}
            </Busy>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setProblem(true)}>
              {t("components_hb_jobview.070")}
            </button>
          </div>
        </>
      ) : (
        <>
          <label className="fp-label" htmlFor="job-problem">
            {t("components_hb_jobview.071")}
          </label>
          <textarea id="job-problem" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("components_hb_jobview.072")} />
          <div className="job-actions">
            <Busy
              className="btn btn-primary btn-sm"
              onClick={async () => {
                if (!text.trim()) return;
                const { data } = await db().auth.getUser();
                const ok = await act(
                  () => db().from("issues").insert({ booking_id: booking.id, raised_by: data.user?.id, issue_type: "not_satisfied", description: text.trim() }),
                  t("extra_job.issue_sent"),
                );
                if (ok) await act(() => db().rpc("set_booking_status", { p_booking: booking.id, p_to: "disputed", p_reason: text.trim() }), t("extra_job.issue_sent2"));
              }}
            >
              {t("components_hb_jobview.073")}
            </Busy>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setProblem(false)}>
              {t("components_hb_jobview.074")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function ReviewCard({ booking, act }: { booking: Booking; act: Act }) {
  const t = useT();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  return (
    <section className="form-card acct-card job-card job-ask">
      <h2 className="acct-h">{t("components_hb_jobview.075")}</h2>
      <div className="job-rate" role="radiogroup" aria-label={t("components_hb_jobview.076")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={t(n > 1 ? "extra_job.stars" : "extra_job.star", { n })} className={n <= stars ? "on" : ""} onClick={() => setStars(n)}>
            ★
          </button>
        ))}
      </div>
      <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("components_hb_jobview.077")} aria-label={t("components_hb_jobview.078")} />
      <div className="job-actions">
        <Busy
          className="btn btn-primary btn-sm"
          onClick={async () => {
            if (!stars) return;
            await act(
              () => db().from("reviews").insert({ booking_id: booking.id, agent_id: booking.agent_id, customer_id: booking.customer_id, stars, comment: comment.trim() || null }),
              t("extra_job.rated"),
            );
          }}
        >
          {t("components_hb_jobview.079")}
        </Busy>
      </div>
    </section>
  );
}

function CancelCard({ booking, act }: { booking: Booking; act: Act }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <div className="job-cancel">
      {!open ? (
        <button type="button" className="fp-remove" onClick={() => setOpen(true)}>
          {t("components_hb_jobview.080")}
        </button>
      ) : (
        <div className="form-card acct-card job-card">
          <h2 className="acct-h">{t("components_hb_jobview.081")}</h2>
          <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("components_hb_jobview.082")} aria-label={t("components_hb_jobview.083")} />
          <div className="job-actions">
            <Busy className="btn btn-primary btn-sm" onClick={() => act(() => db().rpc("set_booking_status", { p_booking: booking.id, p_to: "cancelled", p_reason: reason.trim() || "Cancelled by customer" }), t("extra_job.cancelled"))}>
              {t("components_hb_jobview.084")}
            </Busy>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>
              {t("components_hb_jobview.085")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
