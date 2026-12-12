"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang, pickName } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { District, Town } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { Button, LangSwitch, Loading, Notice, Screen, Steps, Tick, inputCls, labelCls, useGuard } from "@/components/ui";

type Area = { district_id: number; town_id: number | null };
const key = (a: Area) => (a.town_id ? `t${a.town_id}` : `d${a.district_id}`);

export default function JoinAreas() {
  const ok = useGuard("agent");
  const { t, lang } = useLang();
  const { agent } = useSession();
  const router = useRouter();
  const [districts, setDistricts] = useState<District[]>([]);
  const [towns, setTowns] = useState<Town[]>([]);
  const [picked, setPicked] = useState<Area[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!ok || !agent || loaded) return;
    (async () => {
      const [d, tw, mine] = await Promise.all([
        supabase.from("districts").select("id, name_en, name_si, sort_order").order("sort_order"),
        supabase.from("towns").select("id, district_id, name_en, name_si").order("name_en"),
        supabase.from("agent_areas").select("district_id, town_id").eq("agent_id", agent.id),
      ]);
      setDistricts((d.data as District[]) || []);
      setTowns((tw.data as Town[]) || []);
      const m = (mine.data as Area[]) || [];
      setPicked(m);
      setOpen(m[0]?.district_id ?? (d.data as District[])?.[0]?.id ?? null);
      if (d.error || tw.error || mine.error) setErr(errorText(d.error || tw.error || mine.error));
      setLoaded(true);
    })();
  }, [ok, agent, loaded]);

  const keys = useMemo(() => new Set(picked.map(key)), [picked]);
  const tName = (x: Town) => pickName(lang, x.name_en, x.name_si);
  const dName = (x: District) => pickName(lang, x.name_en, x.name_si);

  if (!ok || !loaded || !agent) return <Loading />;

  function toggle(a: Area) {
    const k = key(a);
    setPicked((p) => {
      if (p.some((x) => key(x) === k)) return p.filter((x) => key(x) !== k);
      // Ticking "All of" a district replaces its single towns.
      if (!a.town_id) return [...p.filter((x) => x.district_id !== a.district_id), a];
      return [...p.filter((x) => !(x.district_id === a.district_id && !x.town_id)), a];
    });
  }

  const countIn = (d: number) => picked.filter((x) => x.district_id === d).length;
  const search = q.trim().toLowerCase();
  const found = search ? towns.filter((x) => x.name_en.toLowerCase().includes(search) || (x.name_si || "").includes(q.trim())).slice(0, 8) : [];
  const openD = districts.find((d) => d.id === open);
  const openTowns = towns.filter((x) => x.district_id === open);

  async function save() {
    if (!agent) return;
    if (!picked.length) return setErr(t("pickOneArea"));
    setBusy(true);
    setErr("");
    try {
      const { error: e1 } = await supabase.from("agent_areas").delete().eq("agent_id", agent.id);
      if (e1) throw e1;
      const { error: e2 } = await supabase.from("agent_areas").insert(picked.map((a) => ({ ...a, agent_id: agent.id })));
      if (e2) throw e2;
      router.push(agent.status === "approved" ? "/profile/" : "/join/documents/");
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  }

  const label = (a: Area) => {
    const d = districts.find((x) => x.id === a.district_id);
    if (!a.town_id) return d ? t("allOf", { d: dName(d) }) : "";
    const tw = towns.find((x) => x.id === a.town_id);
    return tw ? tName(tw) : "";
  };

  return (
    <Screen title={t("areasTitle")} back="/join/tasks/" right={<LangSwitch />}
      footer={<Button busy={busy} onClick={save}>{agent.status === "approved" ? t("save") : t("nextDocuments")}</Button>}>
      <Steps n={3} />
      <p className="text-sm text-muted">{t("areasHelp")}</p>

      <div className="relative">
        <label htmlFor="q" className={labelCls}>{t("searchTowns")}</label>
        <span className="absolute top-[38px] left-3.5 text-muted"><Icon name="search" size={18} /></span>
        <input id="q" type="search" className={`${inputCls} pl-10`} placeholder="Nugegoda" value={q} onChange={(e) => setQ(e.target.value)} />
        {found.length > 0 && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-line bg-white shadow-lg">
            {found.map((x) => (
              <button key={x.id} type="button" className="flex w-full items-center gap-3 border-b border-line px-3 py-3 text-left last:border-0"
                onClick={() => { toggle({ district_id: x.district_id, town_id: x.id }); setOpen(x.district_id); setQ(""); }}>
                <Tick on={keys.has(`t${x.id}`)} />
                <span className="flex-1">{tName(x)}</span>
                <span className="text-xs text-muted">{dName(districts.find((d) => d.id === x.district_id) || districts[0])}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {picked.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {picked.map((a) => (
            <button key={key(a)} type="button" onClick={() => toggle(a)} aria-label={`${label(a)} ✕`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-pine bg-mint px-3 text-sm font-semibold text-forest">
              {label(a)} <Icon name="x" size={14} />
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white">
        <div className="max-h-[420px] overflow-y-auto border-r border-line">
          <div className="px-3 py-2.5 text-xs font-bold tracking-wide text-muted uppercase">{t("district")}</div>
          {districts.map((d) => {
            const n = countIn(d.id);
            return (
              <button key={d.id} type="button" onClick={() => setOpen(d.id)} aria-current={open === d.id}
                className={`flex min-h-12 w-full items-center gap-2 border-t border-line px-3 text-left text-[15px] ${open === d.id ? "bg-mint font-semibold" : ""}`}>
                <span className="flex-1">{dName(d)}</span>
                {n > 0 && <span className="rounded-full bg-pine px-1.5 text-xs font-bold text-white">{n}</span>}
                <Icon name="chev" size={16} className="text-muted" />
              </button>
            );
          })}
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {openD && (
            <>
              <div className="px-3 py-2.5 text-xs font-bold tracking-wide text-muted uppercase">{dName(openD)}</div>
              <button type="button" onClick={() => toggle({ district_id: openD.id, town_id: null })}
                className="flex min-h-12 w-full items-center gap-2.5 border-t border-line px-3 text-left text-[15px]">
                <Tick on={keys.has(`d${openD.id}`)} />
                <span>{t("allOf", { d: dName(openD) })}</span>
              </button>
              {openTowns.map((x) => (
                <button key={x.id} type="button" onClick={() => toggle({ district_id: x.district_id, town_id: x.id })}
                  className="flex min-h-12 w-full items-center gap-2.5 border-t border-line px-3 text-left text-[15px]">
                  <Tick on={keys.has(`t${x.id}`) || keys.has(`d${openD.id}`)} />
                  <span>{tName(x)}</span>
                </button>
              ))}
              {openTowns.length === 0 && <p className="border-t border-line p-3 text-[13px] text-muted">{t("noTowns")}</p>}
            </>
          )}
        </div>
      </div>
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
