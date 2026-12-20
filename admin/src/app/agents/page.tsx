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
  // One group per Service Partner (by name), with "Direct agents" (no company) first.
  type Group = { key: string; partner: { id: string; name: string } | null; agents: Agent[] };
  const byPartner = new Map<string, Group>();
  const direct: Group = { key: "direct", partner: null, agents: [] };
  for (const a of sorted) {
    if (!a.partner_id) { direct.agents.push(a); continue; }
    const g = byPartner.get(a.partner_id) ?? { key: a.partner_id, partner: { id: a.partner_id, name: a.service_partners?.name ?? "Service Partner" }, agents: [] };
    g.agents.push(a);
    byPartner.set(a.partner_id, g);
  }
  const groups = [direct, ...[...byPartner.values()].sort((x, y) => x.partner!.name.localeCompare(y.partner!.name))].filter((g) => g.agents.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-serif text-3xl text-forest">Agents</h1>
        <p className="text-sm text-muted">People who signed up on the agent app. Independent agents must be approved before they can be sent jobs. Service Partner staff are screened by their company, so approving them is optional.</p>
      </div>
      {err && <Notice kind="error">{err}</Notice>}
      {sorted.length === 0 && <Card className="text-sm text-muted">No agents have signed up yet.</Card>}
      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`grp-${g.key}`} className="flex flex-col gap-2">
          <div className={`flex flex-wrap items-baseline justify-between gap-2 rounded-xl px-3 py-2 ${g.partner ? "bg-sand text-bark" : "bg-sage text-forest"}`}>
            <h2 id={`grp-${g.key}`} className="text-lg font-bold">
              {g.partner ? `Partner: ${g.partner.name}` : "Direct agents"}
              <span className="ml-2 text-sm font-normal">({g.agents.length})</span>
            </h2>
            {g.partner ? (
              <Link href={`/partners/?open=${g.partner.id}`} className="text-sm underline">Edit partner and team</Link>
            ) : (
              <span className="text-sm">Independent agents who work for Hands Beyond directly</span>
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {g.agents.map((a) => {
              const st = STATUS[a.status];
              const pending = a.agent_tasks.filter((t) => t.approval_status === "pending");
              return (
                <Card key={a.id} className={`flex flex-col gap-3 border-t-4 ${a.partner_id ? "border-t-gold" : "border-t-leaf"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={`/users/agent/?id=${a.profile_id}`} className="text-lg font-bold hover:underline">{a.full_name}</Link>
                      <div className="text-sm text-muted">{[a.phone, a.profiles?.email].filter(Boolean).join(" · ")}</div>
                      <div className="text-xs text-muted">Signed up {dateTime(a.created_at)}{a.rating_count ? ` · ${a.rating_avg} ★ (${a.rating_count})` : ""}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {a.partner_id && <Tag kind="sand">Partner: {a.service_partners?.name ?? "?"} - {a.partner_role === "manager" ? "Manager" : "Staff"}</Tag>}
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
        </section>
      ))}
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
