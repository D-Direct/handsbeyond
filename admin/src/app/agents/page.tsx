"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminShell, Button, Card, Loading, Notice, Tag, btnBase, btnKinds } from "@/components/ui";
import { loadAgentInterest, loadAgents, setAgentStatus, setAgentTask, type AgentInterest } from "@/lib/data";
import { dateTime } from "@/lib/format";
import { useSession } from "@/lib/session";
import { errorText } from "@/lib/supabase";
import type { Agent, AgentStatus } from "@/lib/types";

const STATUS: Record<AgentStatus, { label: string; tone: "green" | "sand" | "red" | "grey" }> = {
  applied: { label: "New application", tone: "sand" },
  under_review: { label: "Under review", tone: "sand" },
  approved: { label: "Approved", tone: "green" },
  paused: { label: "Paused", tone: "red" },
  removed: { label: "Removed", tone: "grey" },
};

const ORDER: AgentStatus[] = ["applied", "under_review", "approved", "paused", "removed"];

export default function AgentsPage() {
  return (
    <AdminShell>
      <Agents />
    </AdminShell>
  );
}

function Agents() {
  const { profile } = useSession();
  const [agents, setAgents] = useState<Agent[] | null>(null);
  const [interest, setInterest] = useState<AgentInterest[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [a, i] = await Promise.all([loadAgents(), loadAgentInterest()]);
      setAgents(a);
      setInterest(i);
      setErr("");
    } catch (e) {
      setErr(errorText(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    refresh();
  }, [refresh]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(null);
  }

  if (!agents) return err ? <Notice kind="error">{err}</Notice> : <Loading />;
  const sorted = [...agents].sort((x, y) => ORDER.indexOf(x.status) - ORDER.indexOf(y.status) || x.full_name.localeCompare(y.full_name));
  const me = profile?.id || "";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-serif text-3xl text-forest">Agents</h1>
        <p className="text-sm text-muted">People who signed up on the agent app. Independent agents must be approved before they can be sent jobs. Service Partner staff are screened by their company, so approving them is optional.</p>
      </div>
      {err && <Notice kind="error">{err}</Notice>}
      {sorted.length === 0 && <Card className="text-sm text-muted">No agents have signed up yet.</Card>}
      <div className="grid gap-3 md:grid-cols-2">
        {sorted.map((a) => {
          const st = STATUS[a.status];
          const pending = a.agent_tasks.filter((t) => t.approval_status === "pending");
          return (
            <Card key={a.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/users/agent/?id=${a.profile_id}`} className="text-lg font-bold hover:underline">{a.full_name}</Link>
                  <div className="text-sm text-muted">{[a.phone, a.profiles?.email].filter(Boolean).join(" · ")}</div>
                  <div className="text-xs text-muted">Signed up {dateTime(a.created_at)}{a.rating_count ? ` · ${a.rating_avg} ★ (${a.rating_count})` : ""}</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {a.partner_id && <Tag kind="green">{a.service_partners?.name}{a.partner_role === "manager" ? " · manager" : " · staff"}</Tag>}
                  <Tag kind={st.tone}>{a.partner_id && a.status !== "approved" && a.status !== "paused" && a.status !== "removed" ? "Partner staff (approval optional)" : st.label}</Tag>
                  {a.status === "approved" && <Tag kind={a.available ? "green" : "grey"}>{a.available ? "Available" : "Not available"}</Tag>}
                </div>
              </div>

              <div className="text-sm">
                <span className="text-muted">Tasks: </span>
                {a.agent_tasks.length ? a.agent_tasks.map((t) => t.tasks?.name_en + (t.approval_status === "pending" ? " (waiting for approval)" : t.approval_status === "refused" ? " (refused)" : "")).join(", ") : "none chosen"}
              </div>
              <div className="text-sm">
                <span className="text-muted">Areas: </span>
                {a.agent_areas.length ? a.agent_areas.map((r) => (r.towns?.name_en ? `${r.towns.name_en} (${r.districts?.name_en})` : `All of ${r.districts?.name_en}`)).join(", ") : "none chosen"}
              </div>

              {pending.length > 0 && (
                <div className="flex flex-col gap-1.5 rounded-xl bg-sand p-2.5">
                  {pending.map((t) => (
                    <div key={t.task_id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span><b>{t.tasks?.name_en}</b> needs approval</span>
                      <span className="flex gap-1.5">
                        <Button kind="secondary" className="min-h-8" busy={busy === `t${a.id}${t.task_id}ok`}
                          onClick={() => run(`t${a.id}${t.task_id}ok`, () => setAgentTask(a.id, t.task_id, "approved", me))}>Approve</Button>
                        <Button kind="danger" className="min-h-8" busy={busy === `t${a.id}${t.task_id}no`}
                          onClick={() => run(`t${a.id}${t.task_id}no`, () => setAgentTask(a.id, t.task_id, "refused", me))}>Refuse</Button>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Link href={`/users/agent/?id=${a.profile_id}`} className={`${btnBase} ${btnKinds.secondary}`}>Edit</Link>
                {a.status !== "approved" && a.status !== "removed" && (
                  <Button busy={busy === a.id + "approved"} onClick={() => run(a.id + "approved", () => setAgentStatus(a.id, "approved", me))}>Approve agent</Button>
                )}
                {a.status === "applied" && (
                  <Button kind="secondary" busy={busy === a.id + "under_review"} onClick={() => run(a.id + "under_review", () => setAgentStatus(a.id, "under_review", me))}>Mark under review</Button>
                )}
                {a.status === "approved" && (
                  <Button kind="danger" busy={busy === a.id + "paused"} onClick={() => run(a.id + "paused", () => setAgentStatus(a.id, "paused", me))}>Pause agent</Button>
                )}
                {a.status === "removed" && (
                  <Button kind="secondary" busy={busy === a.id + "under_review"} onClick={() => run(a.id + "under_review", () => setAgentStatus(a.id, "under_review", me))}>Review again</Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-4">
        <h2 className="font-serif text-2xl text-forest">Interested in joining</h2>
        <p className="text-sm text-muted">
          People who left their details on the website (the agent sign-up link or the home page form) but have not made an agent account yet.
          Contact them on WhatsApp.
        </p>
      </div>
      {interest.length === 0 && <Card className="text-sm text-muted">Nobody yet.</Card>}
      <div className="grid gap-3 md:grid-cols-2">
        {interest.map((p) => {
          const wa = (p.phone || "").replace(/[^\d+]/g, "").replace(/^0/, "+94").replace(/^\+/, "");
          return (
            <Card key={p.id} className="flex flex-col gap-1.5">
              <div className="text-lg font-bold">{p.name}</div>
              <div className="text-sm">
                {p.phone && (wa ? <a className="underline" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">{p.phone}</a> : p.phone)}
                {p.phone && p.email ? " · " : ""}
                {p.email}
              </div>
              {p.area && <div className="text-sm"><span className="text-muted">Area: </span>{p.area}</div>}
              {p.message && <div className="whitespace-pre-wrap text-sm"><span className="text-muted">About: </span>{p.message}</div>}
              <div className="text-xs text-muted">Sent {dateTime(p.created_at)}{p.source_page ? ` · from ${p.source_page}` : ""}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
