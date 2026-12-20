"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang, pickName } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Task, TaskGroup } from "@/lib/types";
import { Button, Card, LangSwitch, Loading, Notice, Screen, Steps, Tag, Tick, useGuard } from "@/components/ui";
import { canWork } from "@/lib/types";

type Mine = { task_id: number; approval_status: "pending" | "approved" | "refused" };

export default function JoinTasks() {
  const ok = useGuard("agent");
  const { t, lang } = useLang();
  const { agent } = useSession();
  const router = useRouter();
  const [groups, setGroups] = useState<TaskGroup[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [mine, setMine] = useState<Mine[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!ok || !agent || loaded) return;
    (async () => {
      const [g, tk, m] = await Promise.all([
        supabase.from("task_groups").select("id, name_en, name_si, sort_order").order("sort_order"),
        supabase.from("tasks").select("id, group_id, slug, name_en, name_si, summary, needs_approval, assignment, nobody_home_wait_minutes, status, sort_order")
          .in("status", ["live", "coming_soon"]).order("sort_order"),
        supabase.from("agent_tasks").select("task_id, approval_status").eq("agent_id", agent.id),
      ]);
      setGroups((g.data as TaskGroup[]) || []);
      setTasks((tk.data as Task[]) || []);
      setMine((m.data as Mine[]) || []);
      setPicked(((m.data as Mine[]) || []).map((r) => r.task_id));
      if (g.error || tk.error || m.error) setErr(errorText(g.error || tk.error || m.error));
      setLoaded(true);
    })();
  }, [ok, agent, loaded]);

  if (!ok || !loaded || !agent) return <Loading />;

  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function save() {
    if (!agent) return;
    if (!picked.length) return setErr(t("pickOneTask"));
    setBusy(true);
    setErr("");
    try {
      const had = mine.map((m) => m.task_id);
      const remove = had.filter((id) => !picked.includes(id));
      const add = picked.filter((id) => !had.includes(id));
      if (remove.length) {
        const { error } = await supabase.from("agent_tasks").delete().eq("agent_id", agent.id).in("task_id", remove);
        if (error) throw error;
      }
      if (add.length) {
        const { error } = await supabase.from("agent_tasks").insert(add.map((task_id) => ({ agent_id: agent.id, task_id })));
        if (error) throw error;
      }
      router.push(canWork(agent) ? "/profile/" : "/join/areas/");
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  }

  const statusOf = (id: number) => mine.find((m) => m.task_id === id)?.approval_status;

  return (
    <Screen title={t("tasksTitle")} back="/join/profile/" right={<LangSwitch />}
      footer={<Button busy={busy} onClick={save}>{canWork(agent) ? t("save") : t("nextAreas")}</Button>}>
      <Steps n={2} />
      <p className="text-sm text-muted">{t("tasksHelp")}</p>
      {groups.map((g) => {
        const list = tasks.filter((x) => x.group_id === g.id);
        if (!list.length) return null;
        return (
          <Card key={g.id} className="px-4 py-1">
            <h2 className="pt-3 pb-1 text-xs font-bold tracking-wide text-muted uppercase">{pickName(lang, g.name_en, g.name_si)}</h2>
            {list.map((x) => {
              const on = picked.includes(x.id);
              const st = statusOf(x.id);
              return (
                <button key={x.id} type="button" aria-pressed={on} onClick={() => toggle(x.id)}
                  className="flex w-full items-center gap-3 border-b border-line py-3 text-left last:border-0">
                  <Tick on={on} />
                  <span className="flex-1 text-[15px]">{pickName(lang, x.name_en, x.name_si)}</span>
                  {st === "pending" && on ? <Tag kind="sand">{t("waitingApproval")}</Tag>
                    : st === "refused" && on ? <Tag kind="red">{t("refused")}</Tag>
                    : x.needs_approval ? <Tag kind="sand">{t("needsApproval")}</Tag>
                    : x.status === "coming_soon" ? <Tag kind="grey">{t("comingSoon")}</Tag> : null}
                </button>
              );
            })}
          </Card>
        );
      })}
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
