"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { site } from "@/config/site";
import { db } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { EstimateNote, PriceEstimate } from "@/components/Currency";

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

const statusText: Record<Status, [string, string]> = {
  requested: ["Request received", "We're finding a trusted agent near the place."],
  offered: ["Finding an agent", "We've asked an agent and are waiting for their reply."],
  awaiting_customer: ["Waiting for you", "An agent suggested a price. Please accept or decline it below."],
  confirmed: ["Agent assigned", "Your agent is booked for the visit."],
  on_the_way: ["Agent on the way", "Your agent is travelling to the place now."],
  in_progress: ["Visit in progress", "Your agent is there now."],
  done: ["Visit done", "Please look at the report below, then confirm or tell us if something isn't right."],
  closed: ["Closed", "This request is complete. Thank you."],
  disputed: ["Under review", "Our team is looking into what you told us and will be in touch."],
  cancelled: ["Cancelled", "This request was cancelled."],
  no_agent_found: ["Not available yet", "Thank you for your request. We don't have an agent for this task in your area just yet, but we've saved your request and someone from our team will contact you personally."],
};

const steps = ["Requested", "Agent assigned", "On the way", "Done"];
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

const eventText: Record<string, string> = {
  on_my_way: "Agent on the way",
  arrived: "Agent arrived",
  started: "Visit started",
  nobody_home: "Nobody answered the door",
  sos: "Agent raised an urgent alert",
  finished: "Visit finished",
};

const canCancel: Status[] = ["requested", "offered", "awaiting_customer", "confirmed"];
const showCode: Status[] = ["confirmed", "on_the_way", "in_progress"];

const money = (n: number | null | undefined) => `${site.currency} ${Number(n ?? 0).toLocaleString("en", { maximumFractionDigits: 2 })}`;
const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Colombo" }) : "";
const langName: Record<string, string> = { en: "English", si: "Sinhala", ta: "Tamil" };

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
  const { ready, customer } = useAuth();
  const [id, setId] = useState<string | null | undefined>(undefined);
  const [job, setJob] = useState<Job | null | undefined>(undefined);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setId(new URLSearchParams(window.location.search).get("id")), 0);
    return () => window.clearTimeout(t);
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
      setErr(/already|no longer/i.test(error.message) ? error.message : "Sorry, that didn't work. Please refresh the page and try again.");
      return false;
    }
    setMsg(done);
    await reload();
    return true;
  };

  if (!ready || id === undefined) return <p className="muted">Loading…</p>;
  if (!customer) return <SignInFirst />;
  if (id && job === undefined) return <p className="muted">Loading…</p>;
  if (!job)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>We couldn&apos;t find this request.</p>
        <Link className="btn btn-primary" href="/account/">
          Back to your account
        </Link>
      </div>
    );

  const b = job.booking;
  const [title, lead] = statusText[b.status] ?? [b.status, ""];
  const step = stepOf[b.status];
  const prices = job.offers.filter((o) => (o.response === "counter_offer" || o.response === "quote") && o.accepted_by_customer === null);
  const waitingBudget = job.budgets.filter((r) => r.status === "waiting");
  const who = b.receiving_parties?.full_name;

  return (
    <div className="job">
      <Link className="job-back" href="/account/">
        ← Your requests
      </Link>
      <div className="job-head">
        <div>
          <h1 className="fp-title">{b.tasks?.name_en ?? "Your request"}</h1>
          <p className="fp-sub">
            {b.reference} · {when(b.scheduled_start)}
            {who ? ` · for ${who}` : ""}
            {b.places ? ` · at ${b.places.label}` : ""}
          </p>
        </div>
        <span className={`fp-tag${["awaiting_customer", "done", "disputed", "cancelled", "no_agent_found"].includes(b.status) ? " warn" : ""}`}>{title}</span>
      </div>

      {step !== undefined && (
        <ol className="job-steps" aria-label="Progress">
          {steps.map((s, i) => (
            <li key={s} className={i < step || b.status === "closed" ? "done" : i === step ? "now" : ""}>
              <span aria-hidden="true">{i < step || b.status === "closed" ? "✓" : i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      )}
      <p className="job-lead">{lead}</p>
      {b.status === "cancelled" && b.cancelled_reason && <p className="fp-sub">Reason: {b.cancelled_reason}</p>}

      {(msg || err) && (
        <p className={err ? "fp-err" : "fp-msg"} role={err ? "alert" : "status"}>
          {err || msg}
        </p>
      )}

      {/* Things waiting for the customer come first. */}
      {b.status === "awaiting_customer" &&
        prices.map((o) => (
          <section key={o.id} className="form-card acct-card job-card job-ask">
            <h2 className="acct-h">The agent suggested a price</h2>
            <p className="job-amount">{money(o.proposed_amount)} <PriceEstimate lkr={o.proposed_amount} className="muted" /></p>
            <EstimateNote className="fp-sub" />
            {o.reason && <p className="job-quote">&ldquo;{o.reason}&rdquo;</p>}
            <p className="fp-sub">If you accept, this agent is booked for the visit. If you decline, we&apos;ll look for another agent.</p>
            <div className="job-actions">
              <Busy className="btn btn-primary btn-sm" onClick={() => act(() => db().rpc("customer_reply_price", { p_offer: o.id, p_accept: true }), "Price accepted. Your agent is booked.")}>
                Accept {money(o.proposed_amount)}
              </Busy>
              <Busy className="btn btn-outline btn-sm" onClick={() => act(() => db().rpc("customer_reply_price", { p_offer: o.id, p_accept: false }), "Price declined. We'll look for another agent.")}>
                Decline
              </Busy>
            </div>
          </section>
        ))}

      {waitingBudget.map((r) => (
        <section key={r.id} className="form-card acct-card job-card job-ask">
          <h2 className="acct-h">The agent needs extra budget</h2>
          <p className="job-amount">{money(r.amount)} <PriceEstimate lkr={r.amount} className="muted" /></p>
          <EstimateNote className="fp-sub" />
          <p className="job-quote">&ldquo;{r.note}&rdquo;</p>
          {r.photo_path && job.urls[r.photo_path] && <Thumb url={job.urls[r.photo_path]} alt="Photo from the agent" />}
          <p className="fp-sub">Asked {when(r.created_at)}. If you decline, the agent carries on within the original budget.</p>
          <div className="job-actions">
            <Busy className="btn btn-primary btn-sm" onClick={() => act(() => db().rpc("customer_decide_budget", { p_request: r.id, p_approve: true }), "Extra budget approved.")}>
              Approve {money(r.amount)}
            </Busy>
            <Busy className="btn btn-outline btn-sm" onClick={() => act(() => db().rpc("customer_decide_budget", { p_request: r.id, p_approve: false }), "Extra budget declined.")}>
              Decline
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
              <h2 className="acct-h">Your agent</h2>
              <div className="job-agent">
                <span className="fp-av">{job.agent.full_name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")}</span>
                <div>
                  <b>{job.agent.full_name}</b>
                  <span className="fp-sub">
                    {job.agent.languages.map((l) => langName[l] ?? l).join(", ")}
                    {job.agent.rating_count ? ` · ★ ${Number(job.agent.rating_avg).toFixed(1)} (${job.agent.rating_count})` : " · New agent"}
                  </span>
                  <span className="fp-sub">Checked and approved by our team{job.agent.member_since ? ` · since ${new Date(job.agent.member_since).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}` : ""}</span>
                </div>
              </div>
            </section>
          )}

          {job.code && showCode.includes(b.status) && (
            <section className="form-card acct-card job-card">
              <h2 className="acct-h">Door code</h2>
              <p className="job-code">{job.code}</p>
              <p className="fp-sub">
                {who ? `Share this with ${who}. ` : ""}The agent says this code at the door, so they know the visit is genuine. Don&apos;t let anyone in who can&apos;t say it.
              </p>
            </section>
          )}

          <section className="form-card acct-card job-card">
            <h2 className="acct-h">Details</h2>
            <dl className="job-dl">
              <dt>When</dt>
              <dd>
                {when(b.scheduled_start)} <span className="fp-sub">(Sri Lanka time)</span>
                {b.is_urgent && <span className="fp-tag warn"> Urgent</span>}
              </dd>
              {who && (
                <>
                  <dt>For</dt>
                  <dd>{who}</dd>
                </>
              )}
              {b.places && (
                <>
                  <dt>Where</dt>
                  <dd>
                    {b.places.label}
                    <span className="fp-sub"> · {b.places.address_line}</span>
                  </dd>
                </>
              )}
              {b.notes && (
                <>
                  <dt>Your note</dt>
                  <dd>{b.notes}</dd>
                </>
              )}
            </dl>
          </section>

          {canCancel.includes(b.status) && <CancelCard booking={b} act={act} />}
        </div>

        <div className="job-col">
          <section className="form-card acct-card job-card">
            <h2 className="acct-h">Visit updates</h2>
            {job.events.length === 0 ? (
              <p className="muted">Updates from the agent will show here on the day.</p>
            ) : (
              <ul className="job-events">
                {job.events.map((e) => (
                  <li key={e.id} className={e.event === "sos" || e.event === "nobody_home" ? "warn" : ""}>
                    <b>{eventText[e.event] ?? e.event}</b> <span className="fp-sub">{when(e.created_at)}</span>
                    {e.note && <span className="fp-sub job-note">{e.note}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {(job.report?.notes || job.photos.length > 0 || job.receipts.length > 0) && (
            <section className="form-card acct-card job-card">
              <h2 className="acct-h">Visit report</h2>
              {job.report?.notes && <p className="job-report">{job.report.notes}</p>}
              {job.photos.length > 0 && (
                <div className="job-photos">
                  {job.photos.map((p) => job.urls[p.file_path] && <Thumb key={p.id} url={job.urls[p.file_path]} alt={`${p.kind === "start" ? "Start" : p.kind === "finish" ? "Finish" : "Visit"} photo, ${when(p.taken_at)}`} label={p.kind === "start" ? "Start" : p.kind === "finish" ? "Finish" : ""} />)}
                </div>
              )}
              {job.receipts.length > 0 && (
                <>
                  <h3 className="job-h3">Receipts</h3>
                  <ul className="job-receipts">
                    {job.receipts.map((r) => (
                      <li key={r.id}>
                        {job.urls[r.photo_path] ? (
                          <a href={job.urls[r.photo_path]} target="_blank" rel="noreferrer">
                            {r.shop_name || "Receipt"}
                          </a>
                        ) : (
                          r.shop_name || "Receipt"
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
              <h2 className="acct-h">Extra budget</h2>
              <ul className="job-receipts">
                {job.budgets
                  .filter((r) => r.status !== "waiting")
                  .map((r) => (
                    <li key={r.id}>
                      <span>
                        {r.note} <span className="fp-sub">· {r.status === "approved" ? "Approved" : "Declined"}</span>
                      </span>
                      <span>{money(r.amount)}</span>
                    </li>
                  ))}
              </ul>
            </section>
          )}

          {job.review && (
            <section className="form-card acct-card job-card">
              <h2 className="acct-h">Your rating</h2>
              <p className="job-stars" aria-label={`${job.review.stars} out of 5 stars`}>
                {"★".repeat(job.review.stars)}
                <span>{"★".repeat(5 - job.review.stars)}</span>
              </p>
              {job.review.comment && <p className="job-quote">&ldquo;{job.review.comment}&rdquo;</p>}
            </section>
          )}

          <p className="acct-small job-help">
            Need help with this request? Email <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Request ${b.reference}`)}`}>{site.email}</a> and mention {b.reference}.
          </p>
        </div>
      </div>
    </div>
  );
}

type Act = (fn: () => PromiseLike<{ error: { message: string } | null }>, done: string) => Promise<boolean>;

function SignInFirst() {
  return (
    <div className="form-card acct-card">
      <p style={{ marginTop: 0 }}>Please sign in to see your request.</p>
      <Link className="btn btn-primary" href={`/sign-in/?next=${encodeURIComponent(typeof window === "undefined" ? "/account/" : window.location.pathname + window.location.search)}`}>
        Sign in
      </Link>
    </div>
  );
}

/** A button that shows it's working while its action runs. */
function Busy({ onClick, className, children }: { onClick: () => Promise<unknown>; className: string; children: React.ReactNode }) {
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
      {busy ? "Please wait…" : children}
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
  const [problem, setProblem] = useState(false);
  const [text, setText] = useState("");
  return (
    <section className="form-card acct-card job-card job-ask">
      <h2 className="acct-h">Is everything OK?</h2>
      {!problem ? (
        <>
          <p className="fp-sub">Confirm when you&apos;re happy with the visit. You can then rate your agent.</p>
          <div className="job-actions">
            <Busy className="btn btn-primary btn-sm" onClick={() => act(() => db().rpc("set_booking_status", { p_booking: booking.id, p_to: "closed", p_reason: "Customer confirmed" }), "Thank you. The request is closed.")}>
              Yes, confirm
            </Busy>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setProblem(true)}>
              Something isn&apos;t right
            </button>
          </div>
        </>
      ) : (
        <>
          <label className="fp-label" htmlFor="job-problem">
            What went wrong?
          </label>
          <textarea id="job-problem" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell us what happened. Our team will look into it." />
          <div className="job-actions">
            <Busy
              className="btn btn-primary btn-sm"
              onClick={async () => {
                if (!text.trim()) return;
                const { data } = await db().auth.getUser();
                const ok = await act(
                  () => db().from("issues").insert({ booking_id: booking.id, raised_by: data.user?.id, issue_type: "not_satisfied", description: text.trim() }),
                  "Thank you. Our team will look into it.",
                );
                if (ok) await act(() => db().rpc("set_booking_status", { p_booking: booking.id, p_to: "disputed", p_reason: text.trim() }), "Thank you. Our team will look into it and contact you.");
              }}
            >
              Send to our team
            </Busy>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setProblem(false)}>
              Back
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function ReviewCard({ booking, act }: { booking: Booking; act: Act }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  return (
    <section className="form-card acct-card job-card job-ask">
      <h2 className="acct-h">Rate your agent</h2>
      <div className="job-rate" role="radiogroup" aria-label="Stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} className={n <= stars ? "on" : ""} onClick={() => setStars(n)}>
            ★
          </button>
        ))}
      </div>
      <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Anything to add? (optional)" aria-label="Comment" />
      <div className="job-actions">
        <Busy
          className="btn btn-primary btn-sm"
          onClick={async () => {
            if (!stars) return;
            await act(
              () => db().from("reviews").insert({ booking_id: booking.id, agent_id: booking.agent_id, customer_id: booking.customer_id, stars, comment: comment.trim() || null }),
              "Thank you for your rating.",
            );
          }}
        >
          Send rating
        </Busy>
      </div>
    </section>
  );
}

function CancelCard({ booking, act }: { booking: Booking; act: Act }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <div className="job-cancel">
      {!open ? (
        <button type="button" className="fp-remove" onClick={() => setOpen(true)}>
          Cancel this request
        </button>
      ) : (
        <div className="form-card acct-card job-card">
          <h2 className="acct-h">Cancel this request?</h2>
          <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" aria-label="Reason" />
          <div className="job-actions">
            <Busy className="btn btn-primary btn-sm" onClick={() => act(() => db().rpc("set_booking_status", { p_booking: booking.id, p_to: "cancelled", p_reason: reason.trim() || "Cancelled by customer" }), "Request cancelled.")}>
              Yes, cancel it
            </Busy>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>
              Keep it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
