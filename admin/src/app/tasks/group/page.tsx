"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AdminShell, Button, Card, Field, Loading, Notice, inputCls, labelCls, useQueryParam } from "@/components/ui";
import { STATUS_WORDS, numOrNull, slugify, type PublishStatus, type TaskGroup } from "@/lib/catalog";
import { supabase, errorText } from "@/lib/supabase";

export default function GroupEditPage() {
  return (
    <AdminShell>
      <GroupEdit />
    </AdminShell>
  );
}

function GroupEdit() {
  const id = useQueryParam("id");
  const router = useRouter();
  const isNew = id === null;

  const [loaded, setLoaded] = useState(false);
  const [original, setOriginal] = useState<TaskGroup | null>(null);
  const [others, setOthers] = useState<{ id: number; slug: string }[]>([]);
  const [taskCount, setTaskCount] = useState(0);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tile, setTile] = useState("");
  const [desc, setDesc] = useState("");
  const [status, setStatus] = useState<PublishStatus>("hidden");
  const [order, setOrder] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  const load = useCallback(async () => {
    if (id === undefined) return;
    const all = await supabase.from("task_groups").select("*").order("sort_order");
    if (all.error) setErr(errorText(all.error));
    const list = (all.data as TaskGroup[]) || [];
    setOthers(list.map((g) => ({ id: g.id, slug: g.slug })));
    if (id) {
      const g = list.find((x) => x.id === Number(id));
      if (!g) setErr("This group was not found.");
      else {
        setOriginal(g);
        setName(g.name_en);
        setSlug(g.slug);
        setTile(g.tile_text || "");
        setDesc(g.description || "");
        setStatus(g.status);
        setOrder(String(g.sort_order));
        const { count } = await supabase.from("tasks").select("id", { count: "exact", head: true }).eq("group_id", g.id);
        setTaskCount(count || 0);
      }
    } else {
      setOrder(String((list.at(-1)?.sort_order ?? 0) + 1));
    }
    setLoaded(true);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    load();
  }, [load]);

  if (!loaded) return err ? <Notice kind="error">{err}</Notice> : <Loading />;
  if (!isNew && !original) return <Notice kind="error">{err || "This group was not found."}</Notice>;

  async function save() {
    setBusy(true);
    setErr("");
    setSaved("");
    try {
      if (!name.trim()) throw new Error("Please enter the group name.");
      const s = slug.trim();
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) throw new Error("The web address can only use small letters, numbers and dashes, e.g. look-after-family.");
      if (others.some((g) => g.slug === s && g.id !== original?.id)) throw new Error(`Another group already uses the web address "${s}".`);
      const o = numOrNull(order);
      if (o != null && (isNaN(o) || o < 0 || !Number.isInteger(o))) throw new Error("Order must be a whole number, 0 or more.");
      const row = { name_en: name.trim(), slug: s, tile_text: tile.trim() || null, description: desc.trim() || null, status, sort_order: o ?? 0 };
      if (original) {
        const { error } = await supabase.from("task_groups").update(row).eq("id", original.id);
        if (error) throw error;
        setOriginal({ ...original, ...row });
        setSaved("Saved. Publish from the Tasks page to update the website.");
      } else {
        const { error } = await supabase.from("task_groups").insert(row);
        if (error) throw error;
        router.replace("/tasks/");
        return;
      }
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link href="/tasks/" className="text-sm font-semibold text-pine">← Back to Tasks</Link>
      <div>
        <h1 className="font-serif text-3xl text-forest">{isNew ? "New group" : original?.name_en}</h1>
        <p className="text-sm text-muted">
          {isNew ? "Groups are the headings tasks sit under on the website. New groups start Hidden." : `${taskCount} task${taskCount === 1 ? "" : "s"} in this group.`}
        </p>
      </div>
      {err && <Notice kind="error">{err}</Notice>}

      <Card className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="name" label="Group name" value={name} placeholder="e.g. Look after my family"
            onChange={(e) => { setName(e.target.value); if (isNew) setSlug(slugify(e.target.value)); setSaved(""); }} />
          <Field id="order" label="Order on the website" value={order} onChange={(e) => setOrder(e.target.value)} inputMode="numeric" />
        </div>
        <div>
          <Field id="slug" label="Web address" value={slug} onChange={(e) => setSlug(e.target.value)} readOnly={!isNew}
            className={`${inputCls} ${!isNew ? "bg-ivory! text-muted" : ""}`} />
          <p className="mt-1 text-xs text-muted">
            handsbeyond.com/services/{slug || "…"}/{" "}
            {isNew ? "Made from the name; you can change it now." : "Fixed once a group is created, so links keep working."}
          </p>
        </div>
        <Field id="tile" label="Short text on the group's tile (optional)" value={tile} onChange={(e) => setTile(e.target.value)} />
        <div>
          <label htmlFor="desc" className={labelCls}>Description</label>
          <textarea id="desc" rows={3} className={`${inputCls} h-auto py-2.5`} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </div>
        <div>
          <label htmlFor="status" className={labelCls}>Status</label>
          <select id="status" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)}>
            {(["live", "coming_soon", "hidden"] as PublishStatus[]).map((s) => <option key={s} value={s}>{STATUS_WORDS[s].label}</option>)}
          </select>
          {status === "hidden" && taskCount > 0 && (
            <p className="mt-1 text-xs font-semibold text-bark">Hiding a group also takes all its tasks off the website.</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Button busy={busy} onClick={save}>{isNew ? "Create group" : "Save changes"}</Button>
          {saved && <span className="text-sm font-semibold text-forest">{saved}</span>}
        </div>
      </Card>
    </div>
  );
}
