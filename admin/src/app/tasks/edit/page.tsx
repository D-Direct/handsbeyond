"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AdminShell, Button, Card, Check, Field, Loading, Notice, Tag, inputCls, labelCls, useQueryParam } from "@/components/ui";
import { STATUS_WORDS, numOrNull, slugify, type PricingMethod, type PublishStatus, type TaskGroup, type TaskRow } from "@/lib/catalog";
import { supabase, errorText } from "@/lib/supabase";

export default function TaskEditPage() {
  return (
    <AdminShell>
      <TaskEdit />
    </AdminShell>
  );
}

/** What the form holds: text boxes stay as text until saving. */
type Form = {
  group_id: string; name_en: string; slug: string; summary: string; description: string; duration_text: string;
  highlights: string; sort_order: string; status: PublishStatus; show_on_home: boolean;
  default_pricing_method_id: string; sample_price: string; price_unit: string; price_note: string;
  needs_receiving_party: boolean; needs_place: boolean;
  commission_pct: string; needs_approval: boolean; assignment: "coordinator" | "open_pool";
  offer_reply_minutes: string; nobody_home_wait_minutes: string; counter_offer_max_ratio: string; cancel_cutoff_hours: string;
  team_notes: string;
};

const EMPTY: Form = {
  group_id: "", name_en: "", slug: "", summary: "", description: "", duration_text: "", highlights: "", sort_order: "",
  status: "hidden", show_on_home: false, default_pricing_method_id: "", sample_price: "", price_unit: "per job", price_note: "",
  needs_receiving_party: true, needs_place: true,
  commission_pct: "", needs_approval: false, assignment: "coordinator",
  offer_reply_minutes: "", nobody_home_wait_minutes: "", counter_offer_max_ratio: "", cancel_cutoff_hours: "", team_notes: "",
};

const str = (v: number | string | null | undefined) => (v == null ? "" : String(v));

/** Pricing methods that make sense as a task's main price, in the words the team uses. */
const MAIN_METHODS = ["fixed", "rate", "quotes", "quote_after_inspection", "contract", "plans", "partner_rates"];

function TaskEdit() {
  const id = useQueryParam("id");
  const groupParam = useQueryParam("group");
  const router = useRouter();
  const isNew = id === null;

  const [loaded, setLoaded] = useState(false);
  const [f, setF] = useState<Form>(EMPTY);
  const [original, setOriginal] = useState<TaskRow | null>(null);
  const [groups, setGroups] = useState<TaskGroup[]>([]);
  const [methods, setMethods] = useState<PricingMethod[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [slugs, setSlugs] = useState<{ id: number; slug: string; group_id: number; show_on_home: boolean; status: PublishStatus }[]>([]);
  const [jobs, setJobs] = useState(0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  const load = useCallback(async () => {
    if (id === undefined) return;
    const [g, m, s, sl] = await Promise.all([
      supabase.from("task_groups").select("*").order("sort_order"),
      supabase.from("pricing_methods").select("id, code, name").in("code", MAIN_METHODS).order("sort_order"),
      supabase.from("settings").select("key, value"),
      supabase.from("tasks").select("id, slug, group_id, show_on_home, status"),
    ]);
    const e = g.error || m.error || s.error || sl.error;
    if (e) setErr(errorText(e));
    setGroups((g.data as TaskGroup[]) || []);
    setMethods((m.data as PricingMethod[]) || []);
    setSettings(Object.fromEntries((s.data || []).map((r) => [r.key, r.value])));
    setSlugs((sl.data as typeof slugs) || []);

    if (id) {
      const [t, h, b] = await Promise.all([
        supabase.from("tasks").select("*").eq("id", Number(id)).maybeSingle(),
        supabase.from("task_highlights").select("text_en").eq("task_id", Number(id)).order("sort_order").order("id"),
        supabase.from("bookings").select("id", { count: "exact", head: true }).eq("task_id", Number(id)),
      ]);
      if (t.error || !t.data) {
        setErr(t.error ? errorText(t.error) : "This task was not found.");
      } else {
        const r = t.data as TaskRow;
        setOriginal(r);
        setJobs(b.count || 0);
        setF({
          group_id: str(r.group_id), name_en: r.name_en, slug: r.slug, summary: r.summary || "", description: r.description || "",
          duration_text: r.duration_text || "", highlights: (h.data || []).map((x) => x.text_en).join("\n"), sort_order: str(r.sort_order),
          status: r.status, show_on_home: !!r.show_on_home, default_pricing_method_id: str(r.default_pricing_method_id), sample_price: str(r.sample_price),
          price_unit: r.price_unit || "", price_note: r.price_note || "",
          needs_receiving_party: r.needs_receiving_party, needs_place: r.needs_place,
          commission_pct: str(r.commission_pct), needs_approval: r.needs_approval, assignment: r.assignment,
          offer_reply_minutes: str(r.offer_reply_minutes), nobody_home_wait_minutes: str(r.nobody_home_wait_minutes),
          counter_offer_max_ratio: str(r.counter_offer_max_ratio), cancel_cutoff_hours: str(r.cancel_cutoff_hours),
          team_notes: r.team_notes || "",
        });
      }
    } else {
      const fixed = (m.data || []).find((x) => x.code === "fixed");
      setF({ ...EMPTY, group_id: groupParam || str(g.data?.[0]?.id), default_pricing_method_id: str(fixed?.id) });
    }
    setLoaded(true);
  }, [id, groupParam]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    load();
  }, [load]);

  if (!loaded) return err ? <Notice kind="error">{err}</Notice> : <Loading />;
  if (!isNew && !original) return <Notice kind="error">{err || "This task was not found."}</Notice>;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setSaved("");
    setF((p) => ({ ...p, [k]: v, ...(k === "name_en" && isNew ? { slug: slugify(String(v)) } : {}) }));
  };
  const text = (k: keyof Form) => ({ value: f[k] as string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value as never) });

  const method = methods.find((m) => String(m.id) === f.default_pricing_method_id);
  const isQuote = !method || ["quotes", "quote_after_inspection", "partner_rates"].includes(method.code);

  // Other tasks in the same group already on the home page.
  const homeOthers = slugs.filter((s) => s.group_id === Number(f.group_id) && s.show_on_home && s.status !== "hidden" && s.id !== original?.id).length;

  // Friendly reminders that don't stop saving.
  const warnings: string[] = [];
  if (f.show_on_home && f.status !== "hidden" && homeOthers >= 4) warnings.push(`This group already has ${homeOthers} tasks on the home page; only the first 4 (by order) are shown.`);
  if (f.status !== "hidden") {
    if (!f.summary.trim()) warnings.push("It has no short summary for the website.");
    if (!f.description.trim()) warnings.push("It has no description for the website.");
    if (!isQuote && !f.sample_price.trim()) warnings.push("It has no sample price, so the website will say \"price on quote\".");
  }

  /** Checks the form and turns it into a database row. Throws a plain message when something is wrong. */
  function toRow() {
    const name = f.name_en.trim();
    if (!name) throw new Error("Please enter the task name.");
    if (!f.group_id) throw new Error("Please choose the group the task belongs to.");
    const slug = f.slug.trim();
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error("The web address can only use small letters, numbers and dashes, e.g. welfare-visit.");
    if (slugs.some((s) => s.slug === slug && s.id !== original?.id)) throw new Error(`Another task already uses the web address "${slug}". Please change the name or the address.`);

    const n = (k: keyof Form, label: string, rule: (x: number) => boolean, ruleText: string, whole = false) => {
      const v = numOrNull(f[k] as string);
      if (v == null) return null;
      if (isNaN(v) || !rule(v) || (whole && !Number.isInteger(v))) throw new Error(`${label} ${ruleText}`);
      return v;
    };
    return {
      group_id: Number(f.group_id),
      name_en: name,
      slug,
      summary: f.summary.trim() || null,
      description: f.description.trim() || null,
      duration_text: f.duration_text.trim() || null,
      sort_order: n("sort_order", "Order", (x) => x >= 0, "must be 0 or more.", true) ?? 0,
      status: f.status,
      show_on_home: f.show_on_home,
      default_pricing_method_id: f.default_pricing_method_id ? Number(f.default_pricing_method_id) : null,
      sample_price: n("sample_price", "Sample price", (x) => x >= 0, "can't be negative."),
      price_unit: f.price_unit.trim() || null,
      price_note: f.price_note.trim() || null,
      needs_receiving_party: f.needs_receiving_party,
      needs_place: f.needs_place,
      commission_pct: n("commission_pct", "Commission", (x) => x >= 0 && x <= 100, "must be between 0 and 100%."),
      needs_approval: f.needs_approval,
      assignment: f.assignment,
      offer_reply_minutes: n("offer_reply_minutes", "Agent reply time", (x) => x > 0, "must be a whole number of minutes above 0.", true),
      nobody_home_wait_minutes: n("nobody_home_wait_minutes", "\"Nobody home\" wait", (x) => x > 0, "must be a whole number of minutes above 0.", true),
      counter_offer_max_ratio: n("counter_offer_max_ratio", "Highest counter-offer", (x) => x >= 1 && x < 100, "must be 1 or more (1.5 means up to 1.5 times the price)."),
      cancel_cutoff_hours: n("cancel_cutoff_hours", "Free cancellation", (x) => x >= 0, "must be a whole number of hours, 0 or more.", true),
      team_notes: f.team_notes.trim() || null,
    };
  }

  async function save() {
    setBusy(true);
    setErr("");
    setSaved("");
    try {
      const row = toRow();
      let taskId = original?.id;
      if (taskId) {
        const { error } = await supabase.from("tasks").update(row).eq("id", taskId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("tasks").insert(row).select("id").single();
        if (error) throw error;
        taskId = data.id as number;
      }
      // "What's included" points: replace them all with what's in the box.
      const points = f.highlights.split("\n").map((x) => x.replace(/^[-•*\s]+/, "").trim()).filter(Boolean);
      const { error: dErr } = await supabase.from("task_highlights").delete().eq("task_id", taskId);
      if (dErr) throw dErr;
      if (points.length) {
        const { error } = await supabase.from("task_highlights").insert(points.map((text_en, i) => ({ task_id: taskId, text_en, sort_order: i + 1 })));
        if (error) throw error;
      }
      if (isNew) {
        router.replace(`/tasks/edit/?id=${taskId}&created=1`);
        return;
      }
      setOriginal((o) => (o ? { ...o, ...row } : o));
      setSaved("Saved. Publish from the Tasks page to update the website.");
    } catch (e) {
      const msg = errorText(e);
      setErr(/duplicate key.*slug/i.test(msg) ? "Another task already uses this web address. Please change it." : msg);
    }
    setBusy(false);
  }

  const created = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("created") === "1";
  const def = (key: string, fallback: string, unit: string) => `Default: ${settings[key] ?? fallback}${unit}`;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 pb-24">
      <Link href="/tasks/" className="text-sm font-semibold text-pine">← Back to Tasks</Link>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-3xl text-forest">{isNew ? "New task" : original?.name_en}</h1>
          <p className="text-sm text-muted">
            {isNew ? "New tasks start Hidden, so you can prepare them before customers see them." : `Used in ${jobs} job${jobs === 1 ? "" : "s"} so far.`}
          </p>
        </div>
        {!isNew && <Tag kind={STATUS_WORDS[original!.status].tone}>{STATUS_WORDS[original!.status].label}</Tag>}
      </div>
      {created && !saved && <Notice kind="ok">Task created. Publish from the Tasks page when you want it on the website.</Notice>}
      {!isNew && jobs > 0 && (
        <Notice kind="info">
          Changing the name also changes it on this task&apos;s existing jobs. Prices already agreed on jobs don&apos;t change.
        </Notice>
      )}

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Status</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {(["live", "coming_soon", "hidden"] as PublishStatus[]).map((s) => (
            <label key={s} className={`cursor-pointer rounded-xl border-[1.5px] p-3 text-sm ${f.status === s ? "border-pine bg-mint" : "border-line"}`}>
              <input type="radio" name="status" className="mr-2 accent-pine" checked={f.status === s} onChange={() => set("status", s)} />
              <b>{STATUS_WORDS[s].label}</b>
              <span className="mt-1 block text-muted">
                {s === "live" && "Shown on the website and ready for jobs."}
                {s === "coming_soon" && "Shown on the website. For now the website shows it the same as Live."}
                {s === "hidden" && "Not on the website or in new requests. Old jobs keep it."}
              </span>
            </label>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">On the website</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="name" label="Task name" {...text("name_en")} placeholder="e.g. Welfare visit" />
          <div>
            <label htmlFor="group" className={labelCls}>Group</label>
            <select id="group" className={inputCls} value={f.group_id} onChange={(e) => set("group_id", e.target.value)}>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name_en}{g.status === "hidden" ? " (hidden)" : ""}</option>)}
            </select>
          </div>
        </div>
        <div>
          <Field id="slug" label="Web address" {...text("slug")} readOnly={!isNew} className={`${inputCls} ${!isNew ? "bg-ivory! text-muted" : ""}`} />
          <p className="mt-1 text-xs text-muted">
            handsbeyond.com/services/…/{f.slug || "…"}{" "}
            {isNew ? "Made from the name; you can change it now." : "Fixed once a task is created, so Google links and bookmarks keep working."}
          </p>
        </div>
        <Field id="summary" label="Short summary (one line)" {...text("summary")} maxLength={160} />
        <div>
          <label htmlFor="desc" className={labelCls}>Description</label>
          <textarea id="desc" rows={4} className={`${inputCls} h-auto py-2.5`} value={f.description} onChange={(e) => set("description", e.target.value)} />
        </div>
        <div>
          <label htmlFor="hl" className={labelCls}>What&apos;s included (one point per line)</label>
          <textarea id="hl" rows={5} className={`${inputCls} h-auto py-2.5`} value={f.highlights} onChange={(e) => set("highlights", e.target.value)}
            placeholder={"Chat and check-in on wellbeing\nPhotos and a short report"} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="dur" label="How long it takes" {...text("duration_text")} placeholder="e.g. ~60–90 mins" />
          <Field id="order" label="Order in its group" {...text("sort_order")} inputMode="numeric" placeholder="1 = first" />
        </div>
        <div>
          <Check on={f.show_on_home} onChange={(v) => set("show_on_home", v)}>Show on the home page (&quot;What do you need help with?&quot;)</Check>
          <p className="mt-1 text-xs text-muted">
            Up to 4 tasks per group fit there. This group has {homeOthers} other task{homeOthers === 1 ? "" : "s"} on the home page. Home page prices stay at $0 until the team confirms them.
          </p>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-bold">Price shown</h2>
          <p className="text-sm text-muted">Shown on the website as a sample price, not a final price.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="method" className={labelCls}>How it is priced</label>
            <select id="method" className={inputCls} value={f.default_pricing_method_id} onChange={(e) => set("default_pricing_method_id", e.target.value)}>
              <option value="">Not set (price on quote)</option>
              {methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <Field id="price" label="Sample price (LKR)" {...text("sample_price")} inputMode="decimal" placeholder={isQuote ? "Not shown for quotes" : "e.g. 12000"} />
          <div>
            <label htmlFor="unit" className={labelCls}>Price per</label>
            <input id="unit" list="units" className={inputCls} {...text("price_unit")} />
            <datalist id="units">{["per job", "per hour", "per visit", "per month", "per day"].map((u) => <option key={u} value={u} />)}</datalist>
          </div>
          <Field id="note" label="Price note (optional)" {...text("price_note")} placeholder="e.g. + items" />
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Request form</h2>
        <Check on={f.needs_receiving_party} onChange={(v) => set("needs_receiving_party", v)}>Ask who receives the help (a family member)</Check>
        <Check on={f.needs_place} onChange={(v) => set("needs_place", v)}>Ask which place (an address)</Check>
      </Card>

      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-bold">How jobs run</h2>
          <p className="text-sm text-muted">Leave a box empty to use the default. These apply straight away to new offers in the admin and agent apps.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="comm" label="Commission (%)" {...text("commission_pct")} inputMode="decimal" placeholder={def("commission_pct", "10", "%")} />
          <Field id="cancel" label="Free cancellation up to (hours before)" {...text("cancel_cutoff_hours")} inputMode="numeric" placeholder={def("cancel_cutoff_hours", "24", " hours")} />
          <Field id="reply" label="Agent must reply within (minutes)" {...text("offer_reply_minutes")} inputMode="numeric" placeholder="Default: no time limit" />
          <Field id="nobody" label="Wait when nobody is home (minutes)" {...text("nobody_home_wait_minutes")} inputMode="numeric" placeholder="Default: not set" />
          <Field id="ratio" label="Highest counter-offer (times the price)" {...text("counter_offer_max_ratio")} inputMode="decimal" placeholder="e.g. 1.5" />
          <div>
            <label htmlFor="assign" className={labelCls}>Who gives out jobs</label>
            <select id="assign" className={inputCls} value={f.assignment} onChange={(e) => set("assignment", e.target.value as Form["assignment"])}>
              <option value="coordinator">The team sends each job to an agent</option>
              <option value="open_pool">Open: any approved agent can take it</option>
            </select>
          </div>
        </div>
        <Check on={f.needs_approval} onChange={(v) => set("needs_approval", v)}>Agents need the team&apos;s approval before doing this task</Check>
      </Card>

      <Card className="flex flex-col gap-2">
        <label htmlFor="notes" className="text-lg font-bold">Team notes</label>
        <p className="text-sm text-muted">Only the team sees these.</p>
        <textarea id="notes" rows={3} className={`${inputCls} h-auto py-2.5`} value={f.team_notes} onChange={(e) => set("team_notes", e.target.value)} />
      </Card>

      {/* Save bar stays at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-col gap-2 px-5 py-3">
          {err && <Notice kind="error">{err}</Notice>}
          {warnings.length > 0 && !err && <Notice kind="warn">Before customers see it: {warnings.join(" ")}</Notice>}
          <div className="flex items-center gap-3">
            <Button busy={busy} onClick={save}>{isNew ? "Create task" : "Save changes"}</Button>
            <Link href="/tasks/" className="text-sm font-semibold text-pine">Cancel</Link>
            {saved && <span className="text-sm font-semibold text-forest">{saved}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
