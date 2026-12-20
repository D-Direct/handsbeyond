"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminShell, Button, Card, Field, Loading, Notice, Tag, btnBase, btnKinds, inputCls, labelCls } from "@/components/ui";
import { loadAgents, loadPartnerJobCounts, loadPartners, savePartner, setAgentPartner, type PartnerBankInput, type PartnerInput } from "@/lib/data";
import { errorText } from "@/lib/supabase";
import type { Agent, PartnerStatus, ServicePartner } from "@/lib/types";

const STATUS: Record<PartnerStatus, { label: string; tone: "green" | "red" | "grey" }> = {
  approved: { label: "Active", tone: "green" },
  paused: { label: "Paused", tone: "red" },
  removed: { label: "Removed", tone: "grey" },
};

export default function PartnersPage() {
  return (
    <AdminShell>
      <Partners />
    </AdminShell>
  );
}

function Partners() {
  const [partners, setPartners] = useState<ServicePartner[] | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [jobs, setJobs] = useState<Record<string, number>>({});
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<string | null>(null); // partner id, "new", or null

  const refresh = useCallback(async () => {
    try {
      const [p, a, j] = await Promise.all([loadPartners(), loadAgents(), loadPartnerJobCounts()]);
      setPartners(p);
      setAgents(a);
      setJobs(j);
      setErr("");
    } catch (e) {
      setErr(errorText(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    refresh();
    // The Agents page links here with ?open=<partner id> to edit that partner straight away.
    const want = new URLSearchParams(window.location.search).get("open");
    if (want) setOpen(want);
  }, [refresh]);

  if (!partners) return err ? <Notice kind="error">{err}</Notice> : <Loading />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-forest">Service Partners</h1>
          <p className="max-w-3xl text-sm text-muted">
            Companies whose own staff do Hands Beyond jobs. The company is paid for the job; customers only see the staff member, under the Hands
            Beyond name. The company screens its staff; approving them here is optional.
          </p>
        </div>
        {open !== "new" && <Button onClick={() => setOpen("new")}>Add a Service Partner</Button>}
      </div>
      {err && <Notice kind="error">{err}</Notice>}

      {open === "new" && (
        <PartnerForm partner={null} onCancel={() => setOpen(null)} onSaved={async (id) => { await refresh(); setOpen(id); }} />
      )}

      {partners.length === 0 && open !== "new" && <Card className="text-sm text-muted">No Service Partners yet.</Card>}

      <div className="flex flex-col gap-3">
        {partners.map((p) => {
          const staff = agents.filter((a) => a.partner_id === p.id);
          const st = STATUS[p.status];
          if (open === p.id) {
            return (
              <div key={p.id} className="flex flex-col gap-3">
                <PartnerForm partner={p} onCancel={() => setOpen(null)} onSaved={async () => { await refresh(); }} />
                <StaffCard partner={p} staff={staff} agents={agents} onChanged={refresh} />
              </div>
            );
          }
          return (
            <Card key={p.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-lg font-bold">{p.name}</div>
                <div className="text-sm text-muted">{[p.contact_name, p.phone, p.email].filter(Boolean).join(" · ") || "No contact details yet"}</div>
                <div className="mt-1 text-sm">
                  {staff.length} staff · {jobs[p.id] || 0} jobs · commission {p.commission_pct != null ? `${p.commission_pct}%` : "per task (default)"}
                </div>
                {staff.length > 0 && (
                  <div className="mt-1 text-sm text-muted">
                    Team: {staff.map((a) => a.full_name + (a.partner_role === "manager" ? " (Manager)" : "")).join(", ")}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Tag kind={st.tone}>{st.label}</Tag>
                <Link href={`/partners/statement/?id=${p.id}`} className={`${btnBase} ${btnKinds.plain}`}>Monthly statement</Link>
                <Button kind="secondary" onClick={() => setOpen(p.id)}>Edit partner &amp; team</Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function PartnerForm({ partner, onCancel, onSaved }: { partner: ServicePartner | null; onCancel: () => void; onSaved: (id: string) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const bank = partner?.service_partner_bank;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) || "").trim() || null;
    const pct = v("commission_pct");
    const p: PartnerInput = {
      name: v("name") || "",
      registration_no: v("registration_no"),
      contact_name: v("contact_name"),
      phone: v("phone"),
      email: v("email"),
      address: v("address"),
      commission_pct: pct === null ? null : Number(pct),
      status: (v("status") as PartnerStatus) || "approved",
      contract_date: v("contract_date"),
      notes: v("notes"),
    };
    const b: PartnerBankInput = { bank_name: v("bank_name"), branch: v("branch"), account_name: v("account_name"), account_number: v("account_number") };
    setBusy(true);
    setMsg(null);
    try {
      const id = await savePartner(partner?.id ?? null, p, b);
      await onSaved(id);
      setMsg({ kind: "ok", text: "Saved." });
    } catch (err) {
      setMsg({ kind: "error", text: errorText(err) });
    }
    setBusy(false);
  }

  return (
    <Card>
      <h2 className="mb-3 text-xl font-bold">{partner ? partner.name : "New Service Partner"}</h2>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field id="name" name="name" label="Company name" defaultValue={partner?.name ?? ""} required />
          <Field id="registration_no" name="registration_no" label="Business registration no." defaultValue={partner?.registration_no ?? ""} />
          <div>
            <label htmlFor="status" className={labelCls}>Status</label>
            <select id="status" name="status" className={inputCls} defaultValue={partner?.status ?? "approved"}>
              {(Object.keys(STATUS) as PartnerStatus[]).map((s) => (
                <option key={s} value={s}>{STATUS[s].label}</option>
              ))}
            </select>
          </div>
          <Field id="contact_name" name="contact_name" label="Contact person" defaultValue={partner?.contact_name ?? ""} />
          <Field id="phone" name="phone" label="Phone / WhatsApp" type="tel" defaultValue={partner?.phone ?? ""} />
          <Field id="email" name="email" label="Email" type="email" defaultValue={partner?.email ?? ""} />
          <Field id="address" name="address" label="Address" defaultValue={partner?.address ?? ""} />
          <Field id="commission_pct" name="commission_pct" label="Hands Beyond commission (%)" type="number" min={0} max={100} step="0.01"
            placeholder="Blank = each task's own rate" defaultValue={partner?.commission_pct ?? ""} />
          <Field id="contract_date" name="contract_date" label="Contract signed on" type="date" defaultValue={partner?.contract_date ?? ""} />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-bold">Bank account for payouts</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field id="bank_name" name="bank_name" label="Bank" defaultValue={bank?.bank_name ?? ""} />
            <Field id="branch" name="branch" label="Branch" defaultValue={bank?.branch ?? ""} />
            <Field id="account_name" name="account_name" label="Account name" defaultValue={bank?.account_name ?? ""} />
            <Field id="account_number" name="account_number" label="Account number" defaultValue={bank?.account_number ?? ""} />
          </div>
        </div>
        <div>
          <label htmlFor="notes" className={labelCls}>Notes (team only)</label>
          <textarea id="notes" name="notes" rows={2} className={`${inputCls} h-auto py-2`} defaultValue={partner?.notes ?? ""} />
        </div>
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        <div className="flex gap-2">
          <Button type="submit" busy={busy}>{partner ? "Save changes" : "Add Service Partner"}</Button>
          <Button kind="plain" onClick={onCancel}>{partner ? "Close" : "Cancel"}</Button>
        </div>
      </form>
    </Card>
  );
}

function StaffCard({ partner, staff, agents, onChanged }: { partner: ServicePartner; staff: Agent[]; agents: Agent[]; onChanged: () => Promise<void> }) {
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  // Only independent agents can join: nobody is both independent and company staff, or in two companies.
  const candidates = agents.filter((a) => !a.partner_id && a.status !== "removed");

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setErr("");
    try {
      await fn();
      await onChanged();
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(null);
  }

  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h3 className="text-lg font-bold">Team at {partner.name}</h3>
        <p className="text-sm text-muted">
          Staff sign up on the agent app like any agent (agent sign-up link), then you add them here. A manager can also do visits.
        </p>
      </div>
      {err && <Notice kind="error">{err}</Notice>}
      {staff.length === 0 && <p className="text-sm text-muted">No staff added yet.</p>}
      {staff.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-sm">
          <div>
            <Link href={`/users/agent/?id=${a.profile_id}`} className="font-semibold hover:underline">{a.full_name}</Link>
            <span className="text-muted"> · {a.phone}</span>
            <div className="mt-1 flex flex-wrap gap-1">
              <Tag kind={a.partner_role === "manager" ? "green" : "grey"}>{a.partner_role === "manager" ? "Manager" : "Staff"}</Tag>
              {a.status === "approved" ? <Tag kind="green">Checked by Hands Beyond</Tag> : a.status === "paused" ? <Tag kind="red">Paused</Tag> : <Tag kind="sand">Not checked by us (optional)</Tag>}
            </div>
          </div>
          <div className="flex gap-1.5">
            <Button kind="secondary" className="min-h-8" busy={busy === "r" + a.id}
              onClick={() => run("r" + a.id, () => setAgentPartner(a.id, partner.id, a.partner_role === "manager" ? "staff" : "manager"))}>
              {a.partner_role === "manager" ? "Make staff" : "Make manager"}
            </Button>
            <Button kind="danger" className="min-h-8" busy={busy === "x" + a.id} onClick={() => run("x" + a.id, () => setAgentPartner(a.id, null, null))}>
              Remove from team
            </Button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
        <div className="min-w-[240px] flex-1">
          <label htmlFor={`add-${partner.id}`} className={labelCls}>Add an agent to this team</label>
          <select id={`add-${partner.id}`} className={inputCls} value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Pick an agent…</option>
            {candidates.map((a) => (
              <option key={a.id} value={a.id}>{a.full_name} · {a.phone}</option>
            ))}
          </select>
        </div>
        <Button disabled={!pick} busy={busy === "add"} onClick={() => run("add", async () => { await setAgentPartner(pick, partner.id, "staff"); setPick(""); })}>
          Add to team
        </Button>
      </div>
    </Card>
  );
}
