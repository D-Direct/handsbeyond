"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminShell, Button, Card, Loading, Notice, Tag, inputCls } from "@/components/ui";
import { loadAlerts, resolveIssue, type DisputedJob, type IssueRow } from "@/lib/data";
import { ago, dateTime, whatsapp } from "@/lib/format";
import { useSession } from "@/lib/session";
import { errorText } from "@/lib/supabase";

/** Plain words for the kinds of report agents and customers can send. */
const KIND: Record<string, string> = {
  safety: "SOS / safety",
  no_show: "Job handed back / no-show",
  other: "Nobody home / other",
  not_satisfied: "Customer not satisfied",
  late_cancel: "Late cancellation",
  damage: "Damage",
};

export default function AlertsPage() {
  return (
    <AdminShell>
      <Alerts />
    </AdminShell>
  );
}

function Alerts() {
  const [data, setData] = useState<{ issues: IssueRow[]; disputed: DisputedJob[] } | null>(null);
  const [err, setErr] = useState("");
  const [showDone, setShowDone] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setData(await loadAlerts());
      setErr("");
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

  if (!data) return err ? <Notice kind="error">{err}</Notice> : <Loading />;

  const open = data.issues.filter((i) => i.status !== "resolved");
  const done = data.issues.filter((i) => i.status === "resolved");

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-forest">Alerts</h1>
          <p className="text-sm text-muted">SOS and &ldquo;nobody home&rdquo; reports from agents, jobs handed back, and jobs where the customer said something isn&apos;t right.</p>
        </div>
        <Button kind="secondary" onClick={refresh}>Refresh</Button>
      </div>

      {err && <Notice kind="error">{err}</Notice>}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">Reports from agents ({open.length})</h2>
        {open.length === 0 && <Card className="text-sm text-muted">Nothing open right now.</Card>}
        {open.map((i) => <IssueCard key={i.id} i={i} onChanged={refresh} />)}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">Customer raised an issue ({data.disputed.length})</h2>
        {data.disputed.length === 0 && <Card className="text-sm text-muted">No disputed jobs.</Card>}
        {data.disputed.map((d) => (
          <Card key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              <b>{d.tasks?.name_en || "Job"}</b> · {d.reference} · {d.customers?.full_name} · visit {dateTime(d.scheduled_start)}
            </span>
            <Link className="font-semibold text-pine underline" href={`/jobs/?job=${d.id}`}>Open job to sort it out and close it</Link>
          </Card>
        ))}
      </section>

      {done.length > 0 && (
        <section className="flex flex-col gap-2">
          <button type="button" className="self-start text-sm font-semibold text-pine underline" onClick={() => setShowDone(!showDone)}>
            {showDone ? "Hide handled reports" : `Show handled reports (${done.length})`}
          </button>
          {showDone && done.map((i) => <IssueCard key={i.id} i={i} onChanged={refresh} />)}
        </section>
      )}
    </div>
  );
}

function IssueCard({ i, onChanged }: { i: IssueRow; onChanged: () => Promise<void> }) {
  const { profile } = useSession();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const handled = i.status === "resolved";
  const urgent = i.issue_type === "safety" && !handled;

  async function markHandled() {
    if (!profile) return;
    setBusy(true);
    setErr("");
    try {
      await resolveIssue(i.id, profile.id, note);
      await onChanged();
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(false);
  }

  return (
    <Card className={`flex flex-col gap-2 text-sm ${urgent ? "border-ember ring-2 ring-ember/20" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <Tag kind={handled ? "grey" : urgent ? "red" : "sand"}>{KIND[i.issue_type] || i.issue_type}</Tag>
          <span className="text-muted">{ago(i.created_at)} · {dateTime(i.created_at)}</span>
        </span>
        {i.booking_id && (
          <Link className="font-semibold text-pine underline" href={`/jobs/?job=${i.booking_id}`}>
            {i.bookings?.reference || "Open job"}{i.bookings?.tasks?.name_en ? ` · ${i.bookings.tasks.name_en}` : ""}
          </Link>
        )}
      </div>
      <p>{i.description}</p>
      {i.bookings?.agents && (
        <p className="text-muted">
          Agent: <b className="text-ink">{i.bookings.agents.full_name}</b> ·{" "}
          <a className="text-pine underline" href={whatsapp(i.bookings.agents.phone)} target="_blank" rel="noreferrer">{i.bookings.agents.phone}</a>
        </p>
      )}
      {handled ? (
        <p className="text-muted">Handled {i.resolved_at ? dateTime(i.resolved_at) : ""}{i.outcome ? ` · ${i.outcome}` : ""}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <input className={`${inputCls} flex-1`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was done (optional), e.g. Called agent, all fine" />
          <Button busy={busy} onClick={markHandled}>Mark handled</Button>
        </div>
      )}
      {err && <Notice kind="error">{err}</Notice>}
    </Card>
  );
}
