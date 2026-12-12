"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { uploadFile, fileUrl } from "@/lib/files";
import { Icon } from "@/components/Icon";
import { Button, Chip, Field, LangSwitch, Loading, Notice, Screen, Steps, inputCls, labelCls, useGuard } from "@/components/ui";

const HOURS = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, "0")}:00`); // 06:00 to 22:00

export default function JoinProfile() {
  const ok = useGuard("login");
  const { t } = useLang();
  const { session, agent, reload } = useSession();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [langs, setLangs] = useState<string[]>(["si"]);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [from, setFrom] = useState("08:00");
  const [to, setTo] = useState("18:00");
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!ok || loaded) return;
    (async () => {
      setPhone(session?.user.phone ? "+" + session.user.phone.replace(/^\+/, "") : "");
      if (agent) {
        setName(agent.full_name);
        setPhone(agent.phone);
        setLangs(agent.languages?.length ? agent.languages : ["si"]);
        setPhotoPath(agent.photo_path);
        setPhotoUrl(await fileUrl("agent-files", agent.photo_path));
        const { data } = await supabase.from("agent_availability").select("weekday, start_time, end_time").eq("agent_id", agent.id);
        if (data && data.length) {
          setDays(data.map((r) => r.weekday as number));
          setFrom(String(data[0].start_time).slice(0, 5));
          setTo(String(data[0].end_time).slice(0, 5));
        }
      }
      setLoaded(true);
    })();
  }, [ok, loaded, agent, session]);

  if (!ok || !loaded) return <Loading />;

  const dayNames = t("days").split(",");
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !session) return;
    setUploading(true);
    setErr("");
    try {
      const path = await uploadFile("agent-files", session.user.id, "photo", f);
      setPhotoPath(path);
      setPhotoUrl(URL.createObjectURL(f));
    } catch (x) {
      setErr(errorText(x));
    }
    setUploading(false);
  }

  async function save() {
    if (!session) return;
    setErr("");
    if (!name.trim() || !phone.trim()) return setErr(t("fullName") + " / " + t("mobile"));
    if (to <= from) return setErr(t("hoursWork"));
    setBusy(true);
    try {
      const row = { full_name: name.trim(), phone: phone.trim(), languages: langs, photo_path: photoPath };
      let agentId = agent?.id;
      if (agentId) {
        const { error } = await supabase.from("agents").update(row).eq("id", agentId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("agents").insert({ ...row, profile_id: session.user.id }).select("id").single();
        if (error) throw error;
        agentId = data.id as string;
      }
      await supabase.from("profiles").update({ display_name: name.trim(), phone: phone.trim() }).eq("id", session.user.id);
      const { error: delErr } = await supabase.from("agent_availability").delete().eq("agent_id", agentId);
      if (delErr) throw delErr;
      if (days.length) {
        const { error } = await supabase.from("agent_availability")
          .insert(days.map((d) => ({ agent_id: agentId, weekday: d, start_time: from, end_time: to })));
        if (error) throw error;
      }
      await reload();
      router.push("/join/tasks/");
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  }

  return (
    <Screen title={t("profileTitle")} back={agent ? "/profile/" : undefined} right={<LangSwitch />}
      footer={<Button busy={busy} onClick={save}>{t("nextTasks")}</Button>}>
      <Steps n={1} />
      <div className="flex items-center gap-3">
        <label className="relative flex h-21 w-21 shrink-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-[1.5px] border-dashed border-pine bg-mint text-[11px] font-semibold text-pine">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a private, short-lived photo link
            <img src={photoUrl} alt={t("changePhoto")} className="h-full w-full object-cover" />
          ) : (
            <><Icon name="cam" size={24} />{uploading ? t("saving") : t("addPhoto")}</>
          )}
          <input type="file" accept="image/*" capture="user" className="sr-only" onChange={onPhoto} aria-label={t("addPhoto")} />
        </label>
        <div className="flex-1">
          <Field id="name" label={t("fullName")} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      </div>
      <Field id="phone" label={t("mobile")} type="tel" inputMode="tel" placeholder="07X XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <div>
        <span className={labelCls}>{t("languagesSpoken")}</span>
        <div className="flex flex-wrap gap-2">
          <Chip on={langs.includes("si")} onClick={() => setLangs(toggle(langs, "si"))}>{t("langSi")}</Chip>
          <Chip on={langs.includes("en")} onClick={() => setLangs(toggle(langs, "en"))}>{t("langEn")}</Chip>
          <Chip on={langs.includes("ta")} onClick={() => setLangs(toggle(langs, "ta"))}>{t("langTa")}</Chip>
        </div>
      </div>
      <div>
        <span className={labelCls}>{t("daysWork")}</span>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <Chip key={d} on={days.includes(d)} onClick={() => setDays(toggle(days, d))}>{dayNames[d]}</Chip>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="from" className={labelCls}>{t("from")}</label>
          <select id="from" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}>
            {HOURS.map((h) => <option key={h}>{h}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="to" className={labelCls}>{t("to")}</label>
          <select id="to" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>
            {HOURS.map((h) => <option key={h}>{h}</option>)}
          </select>
        </div>
      </div>
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
