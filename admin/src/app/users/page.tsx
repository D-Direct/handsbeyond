"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell, Button, Card, Loading, Notice, Tag, inputCls } from "@/components/ui";
import { deleteUser, loadUsers, setUserPassword, updateUser, type UserRow } from "@/lib/data";
import { dateTime } from "@/lib/format";
import { useSession } from "@/lib/session";
import { errorText } from "@/lib/supabase";

type Group = "admin" | "customer" | "agent";

const GROUPS: { id: Group; label: string; hint: string }[] = [
  { id: "admin", label: "Admins", hint: "Can use this admin site: see all bookings, assign jobs, manage agents and users." },
  { id: "customer", label: "Customers", hint: "Signed up on handsbeyond.com to book help." },
  { id: "agent", label: "Agents", hint: "Signed up on the agent app. Approve them on the Agents page." },
];

const ROLE_WORDS: Record<UserRow["role"], string> = { admin: "Admin", customer: "Customer", agent: "Agent", coordinator: "Coordinator" };

function groupOf(u: UserRow): Group {
  return u.role === "admin" || u.role === "coordinator" ? "admin" : u.role;
}

function nameOf(u: UserRow) {
  return u.customers?.full_name || u.agents?.full_name || u.display_name || "(no name yet)";
}

export default function UsersPage() {
  return (
    <AdminShell>
      <Users />
    </AdminShell>
  );
}

function Users() {
  const { profile } = useSession();
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState<Group>("admin");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; text: string; run: () => Promise<void> } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [pwFor, setPwFor] = useState<string | null>(null);
  const [pw, setPw] = useState("");

  const refresh = useCallback(async () => {
    try {
      setUsers(await loadUsers());
      setErr("");
    } catch (e) {
      setErr(errorText(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    refresh();
  }, [refresh]);

  const counts = useMemo(() => {
    const c: Record<Group, number> = { admin: 0, customer: 0, agent: 0 };
    for (const u of users || []) c[groupOf(u)]++;
    return c;
  }, [users]);

  if (!users) return err ? <Notice kind="error">{err}</Notice> : <Loading />;

  const term = q.trim().toLowerCase();
  const list = users.filter(
    (u) => groupOf(u) === tab && (!term || [nameOf(u), u.email, u.phone, u.customers?.phone, u.agents?.phone].some((v) => v?.toLowerCase().includes(term))),
  );
  const group = GROUPS.find((g) => g.id === tab)!;

  async function run(key: string, fn: () => Promise<void>, ok: string) {
    setBusy(key);
    setErr("");
    setMsg("");
    try {
      await fn();
      await refresh();
      setMsg(ok);
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(null);
    setConfirm(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-serif text-3xl text-forest">Users</h1>
        <p className="text-sm text-muted">Everyone who has a login. Change what a login is (customer, agent or admin), set a new password, and turn access off or on.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={tab === g.id} onClick={() => setTab(g.id)}
            className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-sm ${tab === g.id ? "border-pine bg-pine font-semibold text-white" : "border-edge bg-white text-ink hover:bg-mint"}`}>
            {g.label}
            <span className={`rounded-full px-1.5 text-xs ${tab === g.id ? "bg-white/20" : "bg-ivory text-muted"}`}>{counts[g.id]}</span>
          </button>
        ))}
        <input aria-label="Search by name, email or phone" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)}
          className={`${inputCls} ml-auto h-9 max-w-xs`} />
      </div>
      <p className="text-sm text-muted">{group.hint}</p>

      {err && <Notice kind="error">{err}</Notice>}
      {msg && <Notice kind="ok">{msg}</Notice>}

      {list.length === 0 && <Card className="text-sm text-muted">No one here{term ? " matches that search" : " yet"}.</Card>}

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        {list.map((u) => {
          const me = u.id === profile?.id;
          const phone = u.customers?.phone || u.agents?.phone || u.phone;
          return (
            <div key={u.id} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-0">
              <div className="min-w-[220px] flex-1">
                <div className="flex items-center gap-2">
                  {u.role === "agent" || u.role === "customer" ? (
                    <Link href={`/users/${u.role}/?id=${u.id}`} className="font-semibold text-pine hover:underline">{nameOf(u)}</Link>
                  ) : (
                    <span className="font-semibold">{nameOf(u)}</span>
                  )}
                  {me && <Tag kind="grey">You</Tag>}
                  {!u.is_active && <Tag kind="red">Access off</Tag>}
                  {u.role === "agent" && u.agents && <Tag kind={u.agents.status === "approved" ? "green" : "sand"}>{u.agents.status.replace("_", " ")}</Tag>}
                </div>
                <div className="text-sm text-muted">{[u.email, phone, u.customers?.country].filter(Boolean).join(" · ")}</div>
                <div className="text-xs text-muted">Joined {dateTime(u.created_at)}</div>
              </div>

              <label className="flex items-center gap-2 text-sm">
                <span className="text-muted">Type</span>
                <select
                  className={`${inputCls} h-9 w-36`}
                  value={u.role}
                  disabled={me || busy === u.id}
                  onChange={(e) => {
                    const role = e.target.value as UserRow["role"];
                    setConfirm({
                      id: u.id,
                      text:
                        role === "admin"
                          ? `Make ${nameOf(u)} an admin? They will be able to see every booking and customer, assign jobs and manage users.`
                          : `Change ${nameOf(u)} from ${ROLE_WORDS[u.role]} to ${ROLE_WORDS[role]}?`,
                      run: () => updateUser(u.id, { role }),
                    });
                  }}
                >
                  <option value="customer">Customer</option>
                  <option value="agent">Agent</option>
                  <option value="admin">Admin</option>
                  {u.role === "coordinator" && <option value="coordinator">Coordinator</option>}
                </select>
              </label>

              {u.is_active ? (
                <Button kind="danger" disabled={me} busy={busy === u.id + "off"}
                  onClick={() => setConfirm({ id: u.id, text: `Turn off access for ${nameOf(u)}? They will not be able to see or change anything until you turn it back on.`, run: () => updateUser(u.id, { is_active: false }) })}>
                  Turn off access
                </Button>
              ) : (
                <Button kind="secondary" busy={busy === u.id + "on"}
                  onClick={() => run(u.id + "on", () => updateUser(u.id, { is_active: true }), `Access turned back on for ${nameOf(u)}.`)}>
                  Turn access on
                </Button>
              )}

              {(me || (u.role !== "admin" && u.role !== "coordinator")) && (
                <Button kind="secondary" onClick={() => { setPwFor(pwFor === u.id ? null : u.id); setPw(""); setDeleting(null); setConfirm(null); }}>
                  Set password…
                </Button>
              )}

              {!me && u.role !== "admin" && u.role !== "coordinator" && (
                <Button kind="danger" onClick={() => { setDeleting(u.id); setTyped(""); setConfirm(null); }}>
                  Delete…
                </Button>
              )}

              {pwFor === u.id && (
                <form
                  className="flex w-full flex-col gap-2 rounded-xl border border-line bg-mint px-3 py-3 text-sm"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(u.id + "pw", async () => { await setUserPassword(u.id, pw); setPwFor(null); setPw(""); },
                      `New password saved for ${nameOf(u)}. Share it with them privately; they can sign in with it now.`);
                  }}
                >
                  <p>
                    <b>Set a new password for {nameOf(u)}</b> ({u.email}). They can sign in with it straight away, no email needed, and
                    {me ? " your other devices stay signed in." : " they are signed out on their other devices."} Their email is marked as confirmed.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor={`pw-${u.id}`} className="text-ink">New password</label>
                    <div className="w-60">
                      <input id={`pw-${u.id}`} type="text" className={`${inputCls} h-9`} value={pw} onChange={(e) => setPw(e.target.value)}
                        autoComplete="new-password" spellCheck={false} placeholder="At least 8 characters" minLength={8} required />
                    </div>
                    <Button type="submit" disabled={pw.length < 8} busy={busy === u.id + "pw"}>Save password</Button>
                    <Button kind="plain" onClick={() => { setPwFor(null); setPw(""); }}>Cancel</Button>
                  </div>
                </form>
              )}

              {deleting === u.id && (
                <div className="flex w-full flex-col gap-2 rounded-xl border border-[#e2b8af] bg-blush px-3 py-3 text-sm text-ember">
                  <p>
                    <b>Delete {nameOf(u)} completely?</b> This removes the login and everything that belongs only to it
                    {u.role === "customer" ? ": their details, family & places and all their bookings" : ": their agent profile, tasks, areas and job offers"}.
                    It cannot be undone. Use this only for test or dummy accounts; for real people, turn off access instead.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor={`del-${u.id}`} className="text-ink">Type DELETE to confirm</label>
                    <div className="w-32"><input id={`del-${u.id}`} className={`${inputCls} h-9`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></div>
                    <Button kind="danger" disabled={typed.trim() !== "DELETE"} busy={busy === u.id + "del"}
                      onClick={() => run(u.id + "del", async () => { await deleteUser(u.id); setDeleting(null); }, `${nameOf(u)} was deleted.`)}>
                      Delete completely
                    </Button>
                    <Button kind="plain" onClick={() => setDeleting(null)}>Cancel</Button>
                  </div>
                </div>
              )}

              {confirm?.id === u.id && (
                <div className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-sand px-3 py-2 text-sm text-bark">
                  <span className="flex-1">{confirm.text}</span>
                  <Button busy={busy === u.id} onClick={() => run(u.id, confirm.run, "Saved.")}>Yes, save</Button>
                  <Button kind="plain" onClick={() => setConfirm(null)}>Cancel</Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted">You can&apos;t change your own type or turn off your own access, so the site always has at least one admin.</p>
    </div>
  );
}
