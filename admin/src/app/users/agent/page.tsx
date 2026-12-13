"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell, Button, Check, Field, Loading, Notice, Section, Tag, inputCls, labelCls, useQueryParam } from "@/components/ui";
import { mapLink } from "@/lib/format";
import { useSession } from "@/lib/session";
import { supabase, errorText } from "@/lib/supabase";

type District = { id: number; name_en: string };
type Town = { id: number; district_id: number; name_en: string };
type Task = { id: number; group_id: number; name_en: string; needs_approval: boolean };
type Group = { id: number; name_en: string };
type Doc = { id: string; doc_type: string; file_path: string; notes: string | null; check_result: string; created_at: string };

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, "0")}:00`);
const DOC_TYPES: Record<string, string> = { nic: "NIC", police_clearance: "Police clearance", reference: "Reference", certificate: "Certificate", other: "Other" };
const STATUS_WORDS: Record<string, string> = { applied: "New application", under_review: "Under review", approved: "Approved", paused: "Paused", removed: "Removed" };

export default function AgentDetailsPage() {
  return (
    <AdminShell>
      <AgentDetails />
    </AdminShell>
  );
}

function AgentDetails() {
  const profileId = useQueryParam("id");
  const { profile: me } = useSession();
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState("");
  const [email, setEmail] = useState("");
  const [agentId, setAgentId] = useState<string | null>(null);
  const [status, setStatus] = useState("applied");

  // Profile
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [langs, setLangs] = useState<string[]>(["si"]);
  const [homeLat, setHomeLat] = useState("");
  const [homeLng, setHomeLng] = useState("");
  const [available, setAvailable] = useState(false);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [from, setFrom] = useState("08:00");
  const [to, setTo] = useState("18:00");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  // Private
  const [nic, setNic] = useState("");
  const [notes, setNotes] = useState("");
  // Tasks and areas
  const [groups, setGroups] = useState<Group[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [myTasks, setMyTasks] = useState<Record<number, string>>({});
  const [districts, setDistricts] = useState<District[]>([]);
  const [towns, setTowns] = useState<Town[]>([]);
  const [areas, setAreas] = useState<{ district_id: number; town_id: number | null }[]>([]);
  // Documents and bank
  const [docs, setDocs] = useState<Doc[]>([]);
  const [bankId, setBankId] = useState<string | null>(null);
  const [bank, setBank] = useState({ bank_name: "", branch: "", account_name: "", account_number: "" });

  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!profileId) return;
    const [p, a, g, t, d, tw] = await Promise.all([
      supabase.from("profiles").select("email, display_name, phone").eq("id", profileId).maybeSingle(),
      supabase.from("agents").select("id, full_name, phone, languages, home_lat, home_lng, available, status, photo_path").eq("profile_id", profileId).maybeSingle(),
      supabase.from("task_groups").select("id, name_en").order("sort_order"),
      supabase.from("tasks").select("id, group_id, name_en, needs_approval").neq("status", "hidden").order("sort_order"),
      supabase.from("districts").select("id, name_en").order("sort_order"),
      supabase.from("towns").select("id, district_id, name_en").order("name_en"),
    ]);
    const e = p.error || a.error || g.error || t.error || d.error || tw.error;
    if (e) setErr(errorText(e));
    setEmail(p.data?.email || "");
    setGroups((g.data as Group[]) || []);
    setTasks((t.data as Task[]) || []);
    setDistricts((d.data as District[]) || []);
    setTowns((tw.data as Town[]) || []);
    const ag = a.data;
    if (ag) {
      setAgentId(ag.id);
      setStatus(ag.status);
      setName(ag.full_name);
      setPhone(ag.phone);
      setLangs(ag.languages?.length ? ag.languages : ["si"]);
      setHomeLat(ag.home_lat != null ? String(ag.home_lat) : "");
      setHomeLng(ag.home_lng != null ? String(ag.home_lng) : "");
      setAvailable(!!ag.available);
      if (ag.photo_path) {
        const { data } = await supabase.storage.from("agent-files").createSignedUrl(ag.photo_path, 3600);
        setPhotoUrl(data?.signedUrl || null);
      }
      const [av, pr, at, ar, dc, bk] = await Promise.all([
        supabase.from("agent_availability").select("weekday, start_time, end_time").eq("agent_id", ag.id),
        supabase.from("agent_private").select("nic_number, interview_notes").eq("agent_id", ag.id).maybeSingle(),
        supabase.from("agent_tasks").select("task_id, approval_status").eq("agent_id", ag.id),
        supabase.from("agent_areas").select("district_id, town_id").eq("agent_id", ag.id),
        supabase.from("agent_documents").select("id, doc_type, file_path, notes, check_result, created_at").eq("agent_id", ag.id).order("created_at", { ascending: false }),
        supabase.from("agent_bank_accounts").select("id, bank_name, branch, account_name, account_number").eq("agent_id", ag.id).eq("is_current", true).maybeSingle(),
      ]);
      if (av.data?.length) {
        setDays(av.data.map((r) => r.weekday as number));
        setFrom(String(av.data[0].start_time).slice(0, 5));
        setTo(String(av.data[0].end_time).slice(0, 5));
      }
      setNic(pr.data?.nic_number || "");
      setNotes(pr.data?.interview_notes || "");
      setMyTasks(Object.fromEntries((at.data || []).map((r) => [r.task_id, r.approval_status])));
      setAreas((ar.data as { district_id: number; town_id: number | null }[]) || []);
      setDocs((dc.data as Doc[]) || []);
      if (bk.data) {
        setBankId(bk.data.id);
        setBank({ bank_name: bk.data.bank_name || "", branch: bk.data.branch || "", account_name: bk.data.account_name || "", account_number: bk.data.account_number || "" });
      }
    } else {
      setName(p.data?.display_name || "");
      setPhone(p.data?.phone || "");
    }
    setLoaded(true);
  }, [profileId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    load();
  }, [load]);

  const tasksByGroup = useMemo(() => groups.map((g) => ({ g, list: tasks.filter((t) => t.group_id === g.id) })).filter((x) => x.list.length), [groups, tasks]);

  if (profileId === null) return <Notice kind="error">No person chosen. Go back to Users and open someone.</Notice>;
  if (!loaded) return err ? <Notice kind="error">{err}</Notice> : <Loading />;

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setErr("");
    setSaved((s) => ({ ...s, [key]: "" }));
    try {
      await fn();
      setSaved((s) => ({ ...s, [key]: "Saved." }));
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(null);
  }

  async function saveProfile() {
    if (!name.trim() || !phone.trim()) throw new Error("Please enter the name and mobile number.");
    if (to <= from) throw new Error("The finishing time must be after the starting time.");
    const lat = homeLat.trim() ? Number(homeLat) : null;
    const lng = homeLng.trim() ? Number(homeLng) : null;
    if ((lat != null && isNaN(lat)) || (lng != null && isNaN(lng))) throw new Error("Home location must be numbers, e.g. 6.9271 and 79.8612.");
    const row = { full_name: name.trim(), phone: phone.trim(), languages: langs, home_lat: lat, home_lng: lng, available };
    let id = agentId;
    if (id) {
      const { error } = await supabase.from("agents").update(row).eq("id", id);
      if (error) throw error;
    } else {
      const { data, error } = await supabase.from("agents").insert({ ...row, profile_id: profileId }).select("id").single();
      if (error) throw error;
      id = data.id as string;
      setAgentId(id);
    }
    const { error: delErr } = await supabase.from("agent_availability").delete().eq("agent_id", id);
    if (delErr) throw delErr;
    if (days.length) {
      const { error } = await supabase.from("agent_availability").insert(days.map((d) => ({ agent_id: id, weekday: d, start_time: from, end_time: to })));
      if (error) throw error;
    }
  }

  async function savePrivate() {
    const { error } = await supabase.from("agent_private").upsert({ agent_id: agentId, nic_number: nic.trim() || null, interview_notes: notes.trim() || null });
    if (error) throw error;
  }

  async function saveTasks() {
    const { data: cur, error: e0 } = await supabase.from("agent_tasks").select("task_id").eq("agent_id", agentId);
    if (e0) throw e0;
    const had = new Set((cur || []).map((r) => r.task_id as number));
    const want = Object.keys(myTasks).map(Number);
    const remove = [...had].filter((t) => !want.includes(t));
    if (remove.length) {
      const { error } = await supabase.from("agent_tasks").delete().eq("agent_id", agentId).in("task_id", remove);
      if (error) throw error;
    }
    if (want.length) {
      const { error } = await supabase.from("agent_tasks").upsert(
        want.map((task_id) => ({ agent_id: agentId, task_id, approval_status: myTasks[task_id], approved_by: myTasks[task_id] === "approved" ? me?.id : null })),
        { onConflict: "agent_id,task_id" },
      );
      if (error) throw error;
    }
  }

  async function saveAreas() {
    const { error: e1 } = await supabase.from("agent_areas").delete().eq("agent_id", agentId);
    if (e1) throw e1;
    if (areas.length) {
      const { error } = await supabase.from("agent_areas").insert(areas.map((a) => ({ ...a, agent_id: agentId })));
      if (error) throw error;
    }
  }

  async function saveBank() {
    const row = { bank_name: bank.bank_name.trim(), branch: bank.branch.trim() || null, account_name: bank.account_name.trim(), account_number: bank.account_number.trim() };
    if (!row.bank_name || !row.account_name || !row.account_number) throw new Error("Please fill in the bank, account name and account number.");
    if (bankId) {
      const { error } = await supabase.from("agent_bank_accounts").update(row).eq("id", bankId);
      if (error) throw error;
    } else {
      const { data, error } = await supabase.from("agent_bank_accounts").insert({ ...row, agent_id: agentId, is_current: true }).select("id").single();
      if (error) throw error;
      setBankId(data.id as string);
    }
  }

  async function uploadDoc(type: string, note: string, file: File) {
    const ext = file.type === "application/pdf" ? "pdf" : (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${profileId}/${type}${note ? "-" + note : ""}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("agent-files").upload(path, file, { contentType: file.type || undefined });
    if (error) throw error;
    const { data, error: e2 } = await supabase.from("agent_documents")
      .insert({ agent_id: agentId, doc_type: type, file_path: path, notes: note || null })
      .select("id, doc_type, file_path, notes, check_result, created_at").single();
    if (e2) throw e2;
    setDocs((d) => [data as Doc, ...d]);
  }

  async function setDocResult(id: string, result: string) {
    const { error } = await supabase.from("agent_documents").update({ check_result: result, checked_by: me?.id, checked_at: new Date().toISOString() }).eq("id", id);
    if (error) throw error;
    setDocs((d) => d.map((x) => (x.id === id ? { ...x, check_result: result } : x)));
  }

  async function openDoc(path: string) {
    const { data, error } = await supabase.storage.from("agent-files").createSignedUrl(path, 600);
    if (error) return setErr(errorText(error));
    window.open(data.signedUrl, "_blank", "noopener");
  }

  const hasArea = (d: number, t: number | null) => areas.some((a) => a.district_id === d && a.town_id === t);
  function toggleArea(d: number, t: number | null) {
    setAreas((p) => {
      if (p.some((a) => a.district_id === d && a.town_id === t)) return p.filter((a) => !(a.district_id === d && a.town_id === t));
      if (t === null) return [...p.filter((a) => a.district_id !== d), { district_id: d, town_id: null }];
      return [...p.filter((a) => !(a.district_id === d && a.town_id === null)), { district_id: d, town_id: t }];
    });
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link href="/users/" className="text-sm font-semibold text-pine">← Back to Users</Link>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-3xl text-forest">{name || "New agent"}</h1>
          <p className="text-sm text-muted">{email} · Agent details, as the agent fills them in on the agent app.</p>
        </div>
        {agentId && <Tag kind={status === "approved" ? "green" : "sand"}>{STATUS_WORDS[status] || status}</Tag>}
      </div>
      {err && <Notice kind="error">{err}</Notice>}
      {!agentId && <Notice kind="warn">This login hasn&apos;t filled in an agent profile yet. Fill in the profile below and save to create it; then the other sections open.</Notice>}

      <Section title="Profile and working hours" onSave={() => run("profile", saveProfile)} busy={busy === "profile"} saved={saved.profile}>
        <div className="flex items-center gap-4">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a private, short-lived photo link
            <img src={photoUrl} alt="Agent photo" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-mint text-xs text-muted">No photo</div>
          )}
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Field id="name" label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
            <Field id="phone" label="Mobile" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07X XXX XXXX" />
          </div>
        </div>
        <div>
          <span className={labelCls}>Languages</span>
          <div className="flex gap-4">
            {[["si", "Sinhala"], ["en", "English"], ["ta", "Tamil"]].map(([k, l]) => (
              <Check key={k} on={langs.includes(k)} onChange={() => setLangs(toggle(langs, k))}>{l}</Check>
            ))}
          </div>
        </div>
        <div>
          <span className={labelCls}>Days they work</span>
          <div className="flex flex-wrap gap-4">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => <Check key={d} on={days.includes(d)} onChange={() => setDays(toggle(days, d))}>{DAYS[d]}</Check>)}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="from" className={labelCls}>From</label>
            <select id="from" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}>{HOURS.map((h) => <option key={h}>{h}</option>)}</select>
          </div>
          <div>
            <label htmlFor="to" className={labelCls}>To</label>
            <select id="to" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>{HOURS.map((h) => <option key={h}>{h}</option>)}</select>
          </div>
          <Field id="lat" label="Home latitude" value={homeLat} onChange={(e) => setHomeLat(e.target.value)} placeholder="6.9271" />
          <Field id="lng" label="Home longitude" value={homeLng} onChange={(e) => setHomeLng(e.target.value)} placeholder="79.8612" />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Check on={available} onChange={setAvailable}>Available for jobs now</Check>
          {homeLat && homeLng && !isNaN(Number(homeLat)) && <a className="text-sm font-semibold text-pine underline" href={mapLink(Number(homeLat), Number(homeLng))} target="_blank" rel="noreferrer">Check home on the map</a>}
        </div>
      </Section>

      {agentId && (
        <>
          <Section title="Tasks they do" hint="Tick the tasks; choose Approved for tasks that need the team's OK." onSave={() => run("tasks", saveTasks)} busy={busy === "tasks"} saved={saved.tasks}>
            {tasksByGroup.map(({ g, list }) => (
              <div key={g.id}>
                <div className="mb-1 text-sm font-bold text-muted">{g.name_en}</div>
                <div className="flex flex-col gap-1.5">
                  {list.map((t) => (
                    <div key={t.id} className="flex flex-wrap items-center gap-3">
                      <Check on={t.id in myTasks} onChange={(v) => setMyTasks((m) => { const n = { ...m }; if (v) n[t.id] = t.needs_approval ? "pending" : "approved"; else delete n[t.id]; return n; })}>
                        {t.name_en}
                      </Check>
                      {t.id in myTasks && t.needs_approval && (
                        <select aria-label={`Approval for ${t.name_en}`} className={`${inputCls} h-8 w-36`} value={myTasks[t.id]} onChange={(e) => setMyTasks((m) => ({ ...m, [t.id]: e.target.value }))}>
                          <option value="pending">Waiting</option>
                          <option value="approved">Approved</option>
                          <option value="refused">Refused</option>
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </Section>

          <Section title="Areas they cover" hint="Tick a whole district, or open it and pick towns." onSave={() => run("areas", saveAreas)} busy={busy === "areas"} saved={saved.areas}>
            <div className="grid gap-2 sm:grid-cols-2">
              {districts.map((d) => {
                const dTowns = towns.filter((t) => t.district_id === d.id);
                const n = areas.filter((a) => a.district_id === d.id).length;
                return (
                  <details key={d.id} className="rounded-xl border border-line px-3 py-2" open={n > 0 && !hasArea(d.id, null)}>
                    <summary className="cursor-pointer text-sm font-semibold">
                      {d.name_en} {n > 0 && <Tag kind="green">{hasArea(d.id, null) ? "All" : `${n} town${n > 1 ? "s" : ""}`}</Tag>}
                    </summary>
                    <div className="mt-2 flex flex-col gap-1.5">
                      <Check on={hasArea(d.id, null)} onChange={() => toggleArea(d.id, null)}>All of {d.name_en}</Check>
                      {dTowns.map((t) => <Check key={t.id} on={hasArea(d.id, t.id)} onChange={() => toggleArea(d.id, t.id)}>{t.name_en}</Check>)}
                    </div>
                  </details>
                );
              })}
            </div>
          </Section>

          <Section title="Documents" hint="NIC, police clearance and references. Open a file to check it, then mark it.">
            {docs.length === 0 && <p className="text-sm text-muted">No documents yet.</p>}
            {docs.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center gap-3 border-b border-line pb-2 text-sm last:border-0">
                <span className="flex-1"><b>{DOC_TYPES[d.doc_type] || d.doc_type}</b>{d.notes ? ` (${d.notes})` : ""}</span>
                <button type="button" className="font-semibold text-pine underline" onClick={() => openDoc(d.file_path)}>Open</button>
                <select aria-label="Check result" className={`${inputCls} h-8 w-36`} value={d.check_result} onChange={(e) => run("doc" + d.id, () => setDocResult(d.id, e.target.value))}>
                  <option value="pending">Not checked</option>
                  <option value="approved">Looks fine</option>
                  <option value="refused">Not accepted</option>
                </select>
              </div>
            ))}
            <DocUpload onUpload={(type, note, file) => run("upload", () => uploadDoc(type, note, file))} busy={busy === "upload"} />
            {saved.upload && <span className="text-sm font-semibold text-forest">Uploaded.</span>}
          </Section>

          <Section title="Bank details" hint="For paying the agent. Only admins can see these." onSave={() => run("bank", saveBank)} busy={busy === "bank"} saved={saved.bank}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="bank" label="Bank" value={bank.bank_name} onChange={(e) => setBank({ ...bank, bank_name: e.target.value })} />
              <Field id="branch" label="Branch" value={bank.branch} onChange={(e) => setBank({ ...bank, branch: e.target.value })} />
              <Field id="accname" label="Account name" value={bank.account_name} onChange={(e) => setBank({ ...bank, account_name: e.target.value })} />
              <Field id="accno" label="Account number" value={bank.account_number} onChange={(e) => setBank({ ...bank, account_number: e.target.value })} />
            </div>
          </Section>

          <Section title="Team notes (private)" hint="NIC number and interview notes. Only admins can see these; the agent can't." onSave={() => run("private", savePrivate)} busy={busy === "private"} saved={saved.private}>
            <Field id="nic" label="NIC number" value={nic} onChange={(e) => setNic(e.target.value)} />
            <div>
              <label htmlFor="notes" className={labelCls}>Interview notes</label>
              <textarea id="notes" className={`${inputCls} h-28 py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </Section>

          <p className="text-sm text-muted">To approve or pause this agent, use the <Link href="/agents/" className="font-semibold text-pine underline">Agents</Link> page.</p>
        </>
      )}
    </div>
  );
}

function DocUpload({ onUpload, busy }: { onUpload: (type: string, note: string, file: File) => void; busy: boolean }) {
  const [type, setType] = useState("nic");
  const [note, setNote] = useState("front");
  const [file, setFile] = useState<File | null>(null);
  return (
    <div className="flex flex-wrap items-end gap-2 rounded-xl bg-paper p-3">
      <div>
        <label htmlFor="dtype" className={labelCls}>Add a document</label>
        <select id="dtype" className={`${inputCls} h-10 w-44`} value={type} onChange={(e) => { setType(e.target.value); setNote(e.target.value === "nic" ? "front" : ""); }}>
          {Object.entries(DOC_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {type === "nic" && (
        <select aria-label="Side" className={`${inputCls} h-10 w-28`} value={note} onChange={(e) => setNote(e.target.value)}>
          <option value="front">Front</option>
          <option value="back">Back</option>
        </select>
      )}
      <input type="file" accept="image/*,application/pdf" aria-label="File" className="text-sm" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <Button kind="secondary" disabled={!file} busy={busy} onClick={() => file && onUpload(type, note, file)}>Upload</Button>
    </div>
  );
}
