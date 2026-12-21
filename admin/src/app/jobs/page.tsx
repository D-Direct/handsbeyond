"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell, Button, Card, Loading, Notice, Row, Tag, inputCls, useQueryParam } from "@/components/ui";
import { assignJob, assignJobToPartner, canGetJobs, cancelJob, closeJob, fit, moveJob, loadAgents, loadBookings, markNotAvailable, reopenOpportunity, saveFollowUp, setJobPrice, withdrawOffer } from "@/lib/data";
import { ago, canAssign, dateTime, km, mapLink, money, offerLapsed, offerWords, stage, whatsapp } from "@/lib/format";
import { errorText } from "@/lib/supabase";
import type { Agent, Booking, FollowUp } from "@/lib/types";

const FOLLOW_UP: Record<FollowUp, string> = {
  open: "To follow up",
  contacted: "Contacted",
  served_later: "Served later",
  not_possible: "Not possible",
};

type Filter = "action" | "waiting" | "upcoming" | "finished" | "opportunities" | "cancelled" | "all";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "action", label: "Needs action" },
  { id: "waiting", label: "Waiting for agent" },
  { id: "upcoming", label: "Confirmed" },
  { id: "finished", label: "Finished" },
  { id: "opportunities", label: "Opportunities" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

function inFilter(b: Booking, f: Filter) {
  const st = stage(b);
  switch (f) {
    case "action": return st.needsAction;
    case "waiting": return b.status === "offered" && !st.needsAction;
    case "upcoming": return ["confirmed", "on_the_way", "in_progress"].includes(b.status);
    case "finished": return ["done", "closed"].includes(b.status);
    case "opportunities": return b.status === "no_agent_found";
    case "cancelled": return b.status === "cancelled";
    case "all": return true;
  }
}

export default function JobsPage() {
  return (
    <AdminShell>
      <Jobs />
    </AdminShell>
  );
}

function Jobs() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<Filter>("action");
  const [selected, setSelected] = useState<string | null>(null);
  const [refreshedAt, setRefreshedAt] = useState<Date | null>(null);
  const jobParam = useQueryParam("job");

  useEffect(() => {
    if (!jobParam) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- open the job named in the address
    setSelected(jobParam);
    setFilter("all");
  }, [jobParam]);

  const refresh = useCallback(async () => {
    try {
      const [b, a] = await Promise.all([loadBookings(), loadAgents()]);
      setBookings(b);
      setAgents(a);
      setErr("");
      setRefreshedAt(new Date());
    } catch (e) {
      setErr(errorText(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    refresh();
    const t = setInterval(refresh, 60000);
    return () => clearInterval(t);
  }, [refresh]);

  const counts = useMemo(() => {
    const c = {} as Record<Filter, number>;
    for (const f of FILTERS) c[f.id] = (bookings || []).filter((b) => inFilter(b, f.id)).length;
    return c;
  }, [bookings]);

  if (!bookings) return err ? <Notice kind="error">{err}</Notice> : <Loading />;

  const list = bookings
    .filter((b) => inFilter(b, filter))
    .sort((x, y) =>
      filter === "action" || filter === "waiting" || filter === "upcoming"
        ? x.scheduled_start.localeCompare(y.scheduled_start)
        : y.created_at.localeCompare(x.created_at),
    );
  const current = bookings.find((b) => b.id === selected) || null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-forest">Jobs</h1>
          <p className="text-sm text-muted">Booking requests from handsbeyond.com. Pick a job, then send it to an agent.</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          {refreshedAt && <span>Updated {refreshedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>}
          <Button kind="secondary" onClick={refresh}>Refresh</Button>
        </div>
      </div>

      {err && <Notice kind="error">{err}</Notice>}

      <div className="flex flex-wrap gap-2" role="tablist">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
            className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-sm ${filter === f.id ? "border-pine bg-pine font-semibold text-white" : "border-edge bg-white text-ink hover:bg-mint"}`}>
            {f.label}
            <span className={`rounded-full px-1.5 text-xs ${filter === f.id ? "bg-white/20" : f.id === "action" && counts.action ? "bg-blush font-bold text-ember" : "bg-ivory text-muted"}`}>{counts[f.id]}</span>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-2">
          {list.length === 0 && <Card className="text-sm text-muted">No jobs here right now.</Card>}
          {list.map((b) => {
            const st = stage(b);
            const place = b.places?.towns?.name_en || b.places?.districts?.name_en || b.places?.label || "No place given";
            return (
              <button key={b.id} type="button" onClick={() => setSelected(b.id)} aria-pressed={selected === b.id}
                className={`flex flex-col gap-1.5 rounded-2xl border bg-white p-4 text-left hover:border-leaf ${selected === b.id ? "border-pine ring-2 ring-pine/20" : "border-line"}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{b.tasks?.name_en || "Task"}</span>
                  <Tag kind={st.tone}>{st.label}</Tag>
                </div>
                <div className="text-sm text-ink">{dateTime(b.scheduled_start)} · {place}</div>
                <div className="flex justify-between gap-2 text-xs text-muted">
                  <span>{b.reference} · {b.customers?.full_name}{b.is_urgent ? " · Urgent" : ""}</span>
                  <span>{b.agents?.full_name ? `Agent: ${b.agents.full_name}` : `Received ${ago(b.created_at)}`}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:sticky lg:top-20">
          {current ? (
            <JobDetail key={current.id} b={current} agents={agents} onChanged={refresh} />
          ) : (
            <Card className="text-sm text-muted">Pick a job on the left to see the details and assign an agent.</Card>
          )}
        </div>
      </div>
    </div>
  );
}

function JobDetail({ b, agents, onChanged }: { b: Booking; agents: Agent[]; onChanged: () => Promise<void> }) {
  const st = stage(b);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [moveTo, setMoveTo] = useState("");
  const [moveNote, setMoveNote] = useState("");
  const [closing, setClosing] = useState(false);
  const [closeNote, setCloseNote] = useState("");
  // Job price the customer pays (LKR). Until it is set, start from the task's sample price.
  const [price, setPrice] = useState(String(Number(b.total_price) > 0 ? Number(b.total_price) : b.tasks?.sample_price ?? ""));
  const priceNum = Number(price);
  const priceOk = price.trim() !== "" && Number.isFinite(priceNum) && priceNum > 0;

  const place = b.places;
  const placeName = [place?.towns?.name_en, place?.districts?.name_en].filter(Boolean).join(", ");

  const ranked = useMemo(() => {
    // Service Partner members get jobs through their company (below), so only direct agents are listed here.
    return agents
      .filter((a) => canGetJobs(a) && !a.partner_id)
      .map((a) => {
        const f = fit(a, b);
        const dist = km(a.home_lat, a.home_lng, place?.lat, place?.lng);
        const score = (f.doesTask ? 2 : 0) + (f.coversArea ? 2 : 0) + (a.available ? 1 : 0);
        return { a, ...f, dist, score };
      })
      .sort((x, y) => y.score - x.score || (x.dist ?? 9999) - (y.dist ?? 9999));
  }, [agents, b, place?.lat, place?.lng]);
  const good = ranked.filter((r) => r.doesTask && r.coversArea);
  const shown = showAll ? ranked : good;
  const offeredTo = new Set(b.booking_offers.filter((o) => o.response === "waiting").map((o) => o.agent_id));

  async function run(label: string, fn: () => Promise<void>, ok: string) {
    setBusy(label);
    setMsg(null);
    try {
      await fn();
      await onChanged();
      setMsg({ kind: "ok", text: ok });
    } catch (e) {
      setMsg({ kind: "error", text: errorText(e) });
    }
    setBusy(null);
  }

  const picked = ranked.find((r) => r.a.id === pick);

  // Service Partners that can take jobs. A company works from its managers'
  // set-up (tasks and areas): staff need none of their own (decided Dec 2026).
  const companies = useMemo(() => {
    const m = new Map<string, { id: string; name: string; managers: Agent[]; staff: number; doesTask: boolean; coversArea: boolean }>();
    for (const a of agents.filter((x) => x.partner_id && canGetJobs(x))) {
      const c = m.get(a.partner_id!) ?? { id: a.partner_id!, name: a.service_partners?.name || "Company", managers: [], staff: 0, doesTask: false, coversArea: false };
      c.staff += 1;
      if (a.partner_role === "manager") {
        c.managers.push(a);
        const f = fit(a, b);
        c.doesTask ||= f.doesTask;
        c.coversArea ||= f.coversArea;
      }
      m.set(c.id, c);
    }
    const score = (c: { doesTask: boolean; coversArea: boolean }) => (c.doesTask ? 1 : 0) + (c.coversArea ? 1 : 0);
    return [...m.values()].sort((x, y) => score(y) - score(x) || x.name.localeCompare(y.name));
  }, [agents, b]);
  const [company, setCompany] = useState("");
  const [naOpen, setNaOpen] = useState(false);
  const [naNote, setNaNote] = useState("");
  const [fuStatus, setFuStatus] = useState<FollowUp>(b.follow_up_status ?? "open");
  const [fuNote, setFuNote] = useState(b.follow_up_note ?? "");
  const pickedCompany = companies.find((c) => c.id === company);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs text-muted">{b.reference} · received {dateTime(b.created_at)}</div>
          <h2 className="text-xl font-bold">{b.tasks?.name_en}</h2>
        </div>
        <Tag kind={st.tone}>{st.label}</Tag>
      </div>

      <div>
        <Row k="When">{dateTime(b.scheduled_start)}{b.scheduled_end ? ` to ${dateTime(b.scheduled_end)}` : ""}{b.is_urgent && <> · <b className="text-ember">Urgent</b></>}</Row>
        <Row k="Customer">
          <div className="font-semibold">{b.customers?.full_name}</div>
          <div className="text-muted">{[b.customers?.email, b.customers?.phone, b.customers?.country].filter(Boolean).join(" · ")}</div>
        </Row>
        {b.receiving_parties && (
          <Row k="Help for">
            <div className="font-semibold">{b.receiving_parties.full_name}{b.receiving_parties.relationship ? ` (${b.receiving_parties.relationship})` : ""}</div>
            <div className="text-muted">
              <a className="text-pine underline" href={whatsapp(b.receiving_parties.phone)} target="_blank" rel="noreferrer">{b.receiving_parties.phone}</a>
              {" · speaks "}{({ si: "Sinhala", ta: "Tamil", en: "English" } as Record<string, string>)[b.receiving_parties.preferred_language] || b.receiving_parties.preferred_language}
            </div>
            {b.receiving_parties.notes && <div className="mt-1">{b.receiving_parties.notes}</div>}
          </Row>
        )}
        <Row k="Place">
          {place ? (
            <>
              <div className="font-semibold">{place.label}{placeName ? ` · ${placeName}` : ""}</div>
              <div>{place.address_line}</div>
              {place.landmarks && <div className="text-muted">{place.landmarks}</div>}
              <a className="font-semibold text-pine underline" href={mapLink(place.lat, place.lng)} target="_blank" rel="noreferrer">Open map pin</a>
            </>
          ) : <span className="text-muted">Not given</span>}
        </Row>
        {(b.scope || b.notes) && <Row k="Details">{[b.scope, b.notes].filter(Boolean).join(" · ")}</Row>}
        {b.agents && <Row k="Agent"><b>{b.agents.full_name}</b>{b.service_partners && <span className="text-forest"> ({b.service_partners.name})</span>} · <a className="text-pine underline" href={whatsapp(b.agents.phone)} target="_blank" rel="noreferrer">{b.agents.phone}</a></Row>}
        {Number(b.total_price) > 0 && <Row k="Job price">{money(Number(b.total_price))}</Row>}
        {b.cancelled_reason && <Row k="Cancel reason">{b.cancelled_reason}</Row>}
      </div>

      {b.booking_offers.length > 0 && (
        <div>
          <h3 className="mb-1.5 text-sm font-bold">Sent to</h3>
          <ul className="flex flex-col gap-1.5">
            {[...b.booking_offers].sort((x, y) => y.sent_at.localeCompare(x.sent_at)).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-sm">
                <span>
                  <b>{o.agents?.full_name}</b> · sent {ago(o.sent_at)}
                  {o.proposed_amount != null && <> · asked {money(o.proposed_amount)}</>}
                  {o.reason && <span className="text-muted"> · “{o.reason}”</span>}
                </span>
                <span className="flex items-center gap-2">
                  {offerLapsed(o)
                    ? <Tag kind="red">No reply in time</Tag>
                    : <Tag kind={o.response === "accepted" ? "green" : o.response === "waiting" ? "sand" : o.response === "withdrawn" ? "grey" : "red"}>{offerWords[o.response]}</Tag>}
                  {o.response === "waiting" && o.reply_by && !offerLapsed(o) && <span className="text-xs text-muted">reply by {dateTime(o.reply_by)}</span>}
                  {o.response === "waiting" && (
                    <Button kind="plain" className="min-h-8 px-2" busy={busy === "withdraw" + o.id}
                      onClick={() => run("withdraw" + o.id, () => withdrawOffer(b, o.id), "Offer taken back. The job needs an agent again.")}>
                      Take back
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {b.status === "awaiting_customer" && (
        <Notice kind="warn">The agent suggested a different price. The customer can accept or decline it on their job page. If they decline, send the job to another agent here.</Notice>
      )}

      {canAssign(b) && (
        <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-paper p-3">
          <label htmlFor="price" className="text-sm font-bold">Job price (LKR)</label>
          <input id="price" className={inputCls} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))} placeholder="e.g. 5000" />
          <p className="text-xs text-muted">
            What the customer pays. {b.tasks?.sample_price != null ? `Sample price for this task: ${money(b.tasks.sample_price)}${b.tasks.price_unit ? ` ${b.tasks.price_unit}` : ""}. ` : "This task has no sample price. "}
            It is saved when you send the job, and the agent sees their share of it in the offer.
          </p>
        </div>
      )}

      {canAssign(b) && (
        <div className="flex flex-col gap-2 rounded-2xl border border-sage bg-mint/60 p-3">
          <h3 className="text-sm font-bold">{b.booking_offers.some((o) => o.response === "waiting") ? "Send to a different agent" : "Send to an agent"}</h3>
          {good.length === 0 && !showAll && (
            <p className="text-sm text-bark">No approved direct agent covers this task and area yet.</p>
          )}
          <div className="flex max-h-72 flex-col gap-1.5 overflow-auto">
            {shown.map((r) => (
              <label key={r.a.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-3 py-2 text-sm ${pick === r.a.id ? "border-pine ring-2 ring-pine/20" : "border-line"}`}>
                <input type="radio" name="agent" value={r.a.id} checked={pick === r.a.id} onChange={() => setPick(r.a.id)} className="accent-pine" />
                <span className="flex-1">
                  <b>{r.a.full_name}</b>
                  {r.a.partner_id && <span className="text-forest"> · {r.a.service_partners?.name}</span>}
                  <span className="text-muted"> · {r.a.phone}{r.dist != null ? ` · ${r.dist} km from home` : ""}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    <Tag kind={r.doesTask ? "green" : "red"}>{r.doesTask ? "Does this task" : "Not this task"}</Tag>
                    <Tag kind={r.coversArea ? "green" : "red"}>{r.coversArea ? "Covers this area" : "Outside their area"}</Tag>
                    {!r.a.available && <Tag kind="sand">Marked unavailable</Tag>}
                    {offeredTo.has(r.a.id) && <Tag kind="sand">Already sent</Tag>}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <button type="button" className="self-start text-sm font-semibold text-pine underline" onClick={() => setShowAll(!showAll)}>
            {showAll ? "Show only matching agents" : `Show all direct agents who can take jobs (${ranked.length})`}
          </button>
          <Button disabled={!pick || offeredTo.has(pick) || !priceOk} busy={busy === "assign"}
            onClick={() => run("assign", async () => { await setJobPrice(b, priceNum); await assignJob(b, pick); setPick(""); }, `Sent to ${picked?.a.full_name}. It is now in their agent app to accept.`)}>
            {!priceOk ? "Enter the job price first" : picked ? `Send job to ${picked.a.full_name}` : "Pick an agent above"}
          </Button>
          <p className="text-xs text-muted">The agent sees the job in their app and accepts or says no. If they say no, it comes back to “Needs action”.</p>
        </div>
      )}

      {canAssign(b) && companies.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-sage bg-mint/60 p-3">
          <h3 className="text-sm font-bold">Or send to a Service Partner</h3>
          <div className="flex flex-col gap-1.5">
            {companies.map((c) => (
              <label key={c.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-3 py-2 text-sm ${company === c.id ? "border-pine ring-2 ring-pine/20" : "border-line"}`}>
                <input type="radio" name="company" value={c.id} checked={company === c.id} onChange={() => setCompany(c.id)} className="accent-pine" />
                <span className="flex-1">
                  <b>{c.name}</b>
                  <span className="text-muted"> · {c.staff} staff · manager: {c.managers.map((x) => x.full_name).join(", ") || "none yet"}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    <Tag kind={c.doesTask ? "green" : "red"}>{c.doesTask ? "Does this task" : "Not this task"}</Tag>
                    <Tag kind={c.coversArea ? "green" : "red"}>{c.coversArea ? "Covers this area" : "Outside their area"}</Tag>
                    {c.managers.some((x) => offeredTo.has(x.id)) && <Tag kind="sand">Already sent</Tag>}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <Button disabled={!pickedCompany || !pickedCompany.managers.length || !priceOk} busy={busy === "company"}
            onClick={() => run("company", async () => { await setJobPrice(b, priceNum); await assignJobToPartner(b, pickedCompany!.managers.map((x) => x.id)); setCompany(""); }, `Sent to ${pickedCompany?.name}. Their manager accepts it in the agent app and picks who goes.`)}>
            {!priceOk ? "Enter the job price first" : pickedCompany ? (pickedCompany.managers.length ? `Send job to ${pickedCompany.name}` : `${pickedCompany.name} has no manager yet`) : "Pick a company above"}
          </Button>
          <p className="text-xs text-muted">Matching uses the tasks and areas set up for the company&apos;s manager. The company&apos;s manager accepts or declines in the agent app and chooses which of their staff does the job. The customer only sees that staff member.</p>
        </div>
      )}

      {canAssign(b) && (
        naOpen ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-sandline bg-sand p-3">
            <p className="text-sm text-bark">
              <b>Not available yet?</b> The request is kept as an Opportunity and the customer is told we&apos;ll contact them personally.
              Use this when no agent or Service Partner covers this town and task.
            </p>
            <input className={inputCls} value={naNote} onChange={(e) => setNaNote(e.target.value)} placeholder="Note for the team (optional), e.g. No agent in Galle yet" />
            <div className="flex gap-2">
              <Button busy={busy === "na"} onClick={() => run("na", async () => { await markNotAvailable(b, naNote); setNaOpen(false); }, "Saved as an Opportunity. The customer has been told we'll contact them.")}>
                Save as Opportunity
              </Button>
              <Button kind="plain" onClick={() => setNaOpen(false)}>Back</Button>
            </div>
          </div>
        ) : (
          <button type="button" className="self-start text-sm font-semibold text-bark underline" onClick={() => setNaOpen(true)}>Not available yet in this area…</button>
        )
      )}

      {b.status === "no_agent_found" && (
        <div className="flex flex-col gap-2 rounded-2xl border border-sandline bg-sand p-3">
          <h3 className="text-sm font-bold">Opportunity: follow up personally</h3>
          <p className="text-xs text-bark">The customer was told we don&apos;t have an agent for this yet and that someone will contact them.</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(FOLLOW_UP) as FollowUp[]).map((k) => (
              <button key={k} type="button" aria-pressed={fuStatus === k} onClick={() => setFuStatus(k)}
                className={`min-h-9 rounded-full border px-3 text-sm ${fuStatus === k ? "border-pine bg-pine font-semibold text-white" : "border-edge bg-white"}`}>
                {FOLLOW_UP[k]}
              </button>
            ))}
          </div>
          <textarea className={`${inputCls} h-auto py-2`} rows={2} value={fuNote} onChange={(e) => setFuNote(e.target.value)} placeholder="Follow-up notes, e.g. Called on 21 Dec, will try again when we have an agent in Galle" />
          <div className="flex flex-wrap gap-2">
            <Button busy={busy === "fu"} onClick={() => run("fu", () => saveFollowUp(b.id, fuStatus, fuNote), "Follow-up saved.")}>Save follow-up</Button>
            <Button kind="secondary" busy={busy === "reopen"} onClick={() => run("reopen", () => reopenOpportunity(b), "Reopened. The job now needs an agent; send it from here.")}>
              We can do it now: find an agent
            </Button>
          </div>
        </div>
      )}

      {(b.status === "confirmed" || b.status === "on_the_way") && (
        <div className="flex flex-col gap-2 rounded-2xl border border-line bg-paper p-3">
          <h3 className="text-sm font-bold">Move to another agent</h3>
          <p className="text-xs text-muted">If {b.agents?.full_name || "the agent"} can&apos;t go any more. The customer sees the new agent straight away, and the agent is paid the same job price.</p>
          <select className={inputCls} value={moveTo} onChange={(e) => setMoveTo(e.target.value)} aria-label="New agent">
            <option value="">Pick an agent…</option>
            <optgroup label="Direct agents">
              {agents.filter((a) => canGetJobs(a) && !a.partner_id && a.id !== b.agent_id).map((a) => {
                const f = fit(a, b);
                return <option key={a.id} value={a.id}>{a.full_name}{f.doesTask && f.coversArea ? " · matches" : ""}</option>;
              })}
            </optgroup>
            {companies.map((c) => (
              <optgroup key={c.id} label={c.name}>
                {agents.filter((a) => a.partner_id === c.id && canGetJobs(a) && a.id !== b.agent_id).map((a) => (
                  <option key={a.id} value={a.id}>{a.full_name}{a.partner_role === "manager" ? " (manager)" : ""}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <input className={inputCls} value={moveNote} onChange={(e) => setMoveNote(e.target.value)} placeholder="Why (optional), e.g. Agent is unwell" />
          <Button kind="secondary" className="self-start" disabled={!moveTo} busy={busy === "move"}
            onClick={() => run("move", async () => { await moveJob(b, moveTo, moveNote); setMoveTo(""); setMoveNote(""); }, `Moved to ${agents.find((a) => a.id === moveTo)?.full_name}. It is now in their agent app.`)}>
            Move job
          </Button>
        </div>
      )}

      {(b.status === "done" || b.status === "disputed") && (
        closing ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-paper p-3">
            <p className="text-sm">
              {b.status === "done"
                ? "Close this job now? The agent's earning becomes payable. (Finished jobs also close by themselves 48 hours after the visit if the customer does nothing.)"
                : "Close this disputed job once the issue is sorted out with the customer and the agent."}
            </p>
            <input className={inputCls} value={closeNote} onChange={(e) => setCloseNote(e.target.value)} placeholder="Note (optional), e.g. Customer confirmed by phone" />
            <div className="flex gap-2">
              <Button busy={busy === "close"} onClick={() => run("close", async () => { await closeJob(b, closeNote); setClosing(false); }, "Job closed.")}>Close job</Button>
              <Button kind="plain" onClick={() => setClosing(false)}>Back</Button>
            </div>
          </div>
        ) : (
          <Button kind="secondary" className="self-start" onClick={() => setClosing(true)}>Close job…</Button>
        )
      )}

      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      {!["cancelled", "closed", "done", "in_progress", "no_agent_found"].includes(b.status) && (
        cancelling ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-[#e2b8af] bg-blush p-3">
            <label htmlFor="reason" className="text-sm font-semibold text-ember">Why is this job cancelled?</label>
            <input id="reason" className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Customer asked to cancel" />
            <div className="flex gap-2">
              <Button kind="danger" busy={busy === "cancel"} onClick={() => run("cancel", () => cancelJob(b, reason), "Job cancelled.")}>Cancel this job</Button>
              <Button kind="plain" onClick={() => setCancelling(false)}>Keep it</Button>
            </div>
          </div>
        ) : (
          <button type="button" className="self-start text-sm font-semibold text-ember underline" onClick={() => setCancelling(true)}>Cancel job…</button>
        )
      )}
    </Card>
  );
}
