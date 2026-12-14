"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell, Button, Card, Loading, Notice, Tag, inputCls } from "@/components/ui";
import { STATUS_WORDS, loadPublishedAt, publishWebsite, type PublishStatus, type TaskGroup, type TaskRow } from "@/lib/catalog";
import { ago, dateTime, money } from "@/lib/format";
import { supabase, errorText } from "@/lib/supabase";

export default function TasksPage() {
  return (
    <AdminShell>
      <Tasks />
    </AdminShell>
  );
}

type Filter = "all" | PublishStatus;
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "coming_soon", label: "Coming soon" },
  { key: "hidden", label: "Hidden" },
];

function Tasks() {
  const [groups, setGroups] = useState<TaskGroup[] | null>(null);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const refresh = useCallback(async () => {
    const [g, t, p] = await Promise.all([
      supabase.from("task_groups").select("*").order("sort_order").order("id"),
      supabase.from("tasks").select("*").order("sort_order").order("id"),
      loadPublishedAt().catch(() => null),
    ]);
    const e = g.error || t.error;
    if (e) setErr(errorText(e));
    setGroups((g.data as TaskGroup[]) || []);
    setTasks((t.data as TaskRow[]) || []);
    setPublishedAt(p);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    refresh();
  }, [refresh]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return tasks.filter((t) => (filter === "all" || t.status === filter) && (!s || t.name_en.toLowerCase().includes(s) || t.slug.includes(s)));
  }, [tasks, filter, q]);

  if (!groups) return err ? <Notice kind="error">{err}</Notice> : <Loading />;

  const count = (f: Filter) => (f === "all" ? tasks.length : tasks.filter((t) => t.status === f).length);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-forest">Tasks</h1>
          <p className="text-sm text-muted">The tasks customers can request, their sample prices and how jobs for them run.</p>
        </div>
        <Link href="/tasks/group/" className="text-sm font-semibold text-pine hover:underline">+ Add group</Link>
      </div>
      {err && <Notice kind="error">{err}</Notice>}

      <PublishBar groups={groups} tasks={tasks} publishedAt={publishedAt} onPublished={refresh} />

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}
            className={`rounded-full border-[1.5px] px-4 py-1.5 text-sm font-semibold ${filter === f.key ? "border-forest bg-forest text-white" : "border-line bg-white text-ink hover:border-pine"}`}>
            {f.label} <span className="ml-1 opacity-70">{count(f.key)}</span>
          </button>
        ))}
        <div className="ml-auto w-64">
          <input aria-label="Search tasks" placeholder="Search tasks" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} h-10`} />
        </div>
      </div>

      {groups.map((g) => {
        const list = shown.filter((t) => t.group_id === g.id);
        if ((q || filter !== "all") && !list.length) return null;
        return (
          <Card key={g.id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">{g.name_en}</h2>
                <Tag kind={STATUS_WORDS[g.status].tone}>{STATUS_WORDS[g.status].label}</Tag>
              </div>
              <div className="flex gap-4 text-sm font-semibold text-pine">
                <Link href={`/tasks/group/?id=${g.id}`} className="hover:underline">Edit group</Link>
                <Link href={`/tasks/edit/?group=${g.id}`} className="hover:underline">+ Add task</Link>
              </div>
            </div>
            {list.length === 0 && <p className="py-2 text-sm text-muted">No tasks in this group yet.</p>}
            {list.map((t) => (
              <Link key={t.id} href={`/tasks/edit/?id=${t.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl px-2 py-2 hover:bg-mint sm:grid-cols-[1fr_200px_200px]">
                <div className="min-w-0">
                  <div className="font-semibold">{t.name_en}</div>
                  <div className="truncate text-xs text-muted">{t.summary || "No summary yet"}</div>
                </div>
                <div className="hidden text-sm sm:block">
                  {t.sample_price != null ? `${money(t.sample_price)} ${t.price_unit || ""}` : <span className="text-muted">Price on quote</span>}
                </div>
                <div className="flex gap-1.5 justify-self-end">
                  {t.show_on_home && t.status !== "hidden" && <Tag kind="green">Home page</Tag>}
                  <Tag kind={STATUS_WORDS[t.status].tone}>{STATUS_WORDS[t.status].label}</Tag>
                </div>
              </Link>
            ))}
          </Card>
        );
      })}
    </div>
  );
}

/** Shows whether there are saved changes the website doesn't have yet, with the Publish button. */
function PublishBar({ groups, tasks, publishedAt, onPublished }: {
  groups: TaskGroup[]; tasks: TaskRow[]; publishedAt: string | null; onPublished: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const since = publishedAt ? new Date(publishedAt).getTime() : 0;
  const changed = [...groups, ...tasks].filter((r) => new Date(r.updated_at).getTime() > since).length;

  async function publish() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await publishWebsite();
      setMsg({ kind: "ok", text: r.alreadyQueued
        ? "The website was already being updated. Your changes will be included; check again in a few minutes."
        : "Publishing started. The website will show your changes in about 2–3 minutes." });
      await onPublished();
    } catch (e) {
      setMsg({ kind: "error", text: errorText(e) });
    }
    setBusy(false);
  }

  return (
    <Card className={`flex flex-col gap-3 ${changed ? "border-sandline! bg-sand!" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <div className="font-bold">
            {changed ? `${changed} change${changed > 1 ? "s" : ""} not on the website yet` : "The website is up to date"}
          </div>
          <div className="text-muted">
            {publishedAt ? `Last published ${dateTime(publishedAt)} (${ago(publishedAt)}).` : "Not published from here yet."}
            {" "}Saved changes reach the admin and agent apps straight away, and handsbeyond.com after you publish.
          </div>
        </div>
        <Button busy={busy} onClick={publish}>Publish to website</Button>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
    </Card>
  );
}
