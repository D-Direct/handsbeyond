"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang, pickName, type TKey } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { when } from "@/lib/format";
import type { CompanyJob, TeamMember } from "@/lib/types";
import { Card, Loading, Notice, Screen, Tag, useGuard } from "@/components/ui";

const STATUS_WORD: Partial<Record<string, TKey>> = {
  confirmed: "booked",
  on_the_way: "onTheWay",
  in_progress: "tabNow",
  done: "waitingConfirm",
  closed: "closed",
  disputed: "disputed",
  cancelled: "cancelled",
};

/**
 * Service Partner managers: the company's jobs (who is doing each, move a
 * job to someone else until it starts) and the team. Managers only.
 */
export default function TeamPage() {
  const ok = useGuard("approved");
  const { t, lang } = useLang();
  const { agent } = useSession();
  const router = useRouter();
  const [jobs, setJobs] = useState<CompanyJob[] | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const isManager = agent?.partner_role === "manager";

  const load = useCallback(async () => {
    const [j, m] = await Promise.all([supabase.rpc("partner_jobs"), supabase.rpc("partner_team")]);
    if (j.error || m.error) setErr(errorText(j.error || m.error));
    setJobs((j.data as CompanyJob[]) || []);
    setTeam((m.data as TeamMember[]) || []);
  }, []);

  useEffect(() => {
    if (!ok || !agent) return;
    if (!isManager) {
      router.replace("/profile/");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load of the company's jobs
    load();
  }, [ok, agent, isManager, load, router]);

  if (!ok || !agent || !isManager || jobs === null) return <Screen title={t("myCompany")} back="/profile/"><Loading /></Screen>;

  async function move(bookingId: string, staffId: string) {
    setBusy(bookingId);
    setErr("");
    setMsg("");
    const { error } = await supabase.rpc("partner_reassign", { p_booking: bookingId, p_staff: staffId });
    if (error) setErr(errorText(error));
    else setMsg(t("moved"));
    await load();
    setBusy(null);
  }

  const active = jobs.filter((j) => ["confirmed", "on_the_way", "in_progress"].includes(j.status));
  const rest = jobs.filter((j) => !active.includes(j));

  const jobCard = (j: CompanyJob) => (
    <Card key={j.booking_id} className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[17px] font-bold">{pickName(lang, j.task_name_en, j.task_name_si)}</div>
          <div className="text-sm text-muted">{[j.town_name, j.district_name].filter(Boolean).join(", ")}</div>
          <div className="text-sm text-muted">{when(j.scheduled_start, lang)} · {j.reference}</div>
        </div>
        <Tag kind={j.status === "confirmed" ? "green" : j.status === "on_the_way" || j.status === "in_progress" ? "sand" : "grey"}>{t(STATUS_WORD[j.status] ?? "booked")}</Tag>
      </div>
      <div className="text-sm"><span className="text-muted">{t("assignedTo")}: </span><b>{j.agent_name || "—"}</b></div>
      {j.status === "confirmed" && team.length > 1 && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">{t("moveTo")}</span>
          <select value="" disabled={busy === j.booking_id} onChange={(e) => e.target.value && move(j.booking_id, e.target.value)}
            className="min-h-10 flex-1 rounded-xl border border-edge bg-white px-2">
            <option value="">{t("pickPerson")}</option>
            {team.filter((m) => m.agent_id !== j.agent_id).map((m) => (
              <option key={m.agent_id} value={m.agent_id}>{m.full_name}{m.is_me ? ` (${t("me")})` : ""}</option>
            ))}
          </select>
        </label>
      )}
    </Card>
  );

  return (
    <Screen title={t("myCompany")} back="/profile/">
      <p className="text-sm text-muted">{t("companyNote")}</p>
      {err && <Notice kind="error">{err}</Notice>}
      {msg && <Notice kind="ok">{msg}</Notice>}

      <h2 className="text-[15px] font-bold">{t("companyJobs")}</h2>
      {jobs.length === 0 && <Card className="text-sm text-muted">{t("noCompanyJobs")}</Card>}
      {active.map(jobCard)}
      {rest.slice(0, 30).map(jobCard)}

      <h2 className="mt-2 text-[15px] font-bold">{t("team")}</h2>
      <Card className="px-4 py-1">
        {team.map((m) => (
          <div key={m.agent_id} className="flex min-h-13 items-center justify-between gap-3 border-b border-line py-2 last:border-0">
            <div>
              <div className="font-semibold">{m.full_name}{m.is_me ? ` (${t("me")})` : ""}</div>
              <div className="text-xs text-muted">{m.phone}</div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Tag kind={m.partner_role === "manager" ? "green" : "grey"}>{t(m.partner_role === "manager" ? "managerWord" : "staffWord")}</Tag>
              <span className="text-xs text-muted">{t("activeJobs", { n: m.open_jobs })}</span>
            </div>
          </div>
        ))}
      </Card>
    </Screen>
  );
}
