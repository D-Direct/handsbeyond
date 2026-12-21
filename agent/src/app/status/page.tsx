"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useLang, pickName, type TKey } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { Icon } from "@/components/Icon";
import { ButtonLink, Card, LangSwitch, Loading, Screen, Tag, useGuard } from "@/components/ui";
import { canWork, seesMoney } from "@/lib/types";

type TaskRow = { task_id: number; approval_status: string; tasks: { name_en: string; name_si: string | null } | null };

function Step({ done, label, fix }: { done: boolean; label: string; fix?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] text-white ${done ? "border-pine bg-pine" : "border-edge bg-white"}`}>
        {done && <Icon name="check" size={16} />}
      </span>
      <div>
        <div className="text-[15px] font-semibold">{label}</div>
        {fix && <div className="text-[13px] text-muted">{fix}</div>}
      </div>
    </div>
  );
}

export default function Status() {
  const ok = useGuard("agent");
  const { t, lang } = useLang();
  const { agent, reload } = useSession();
  const router = useRouter();
  const [info, setInfo] = useState<{ tasks: TaskRow[]; areas: number; docs: string[]; bank: boolean } | null>(null);

  useEffect(() => {
    if (!ok || !agent) return;
    if (canWork(agent)) {
      router.replace("/jobs/");
      return;
    }
    (async () => {
      const [tk, ar, dc, bk] = await Promise.all([
        supabase.from("agent_tasks").select("task_id, approval_status, tasks(name_en, name_si)").eq("agent_id", agent.id),
        supabase.from("agent_areas").select("id", { count: "exact", head: true }).eq("agent_id", agent.id),
        supabase.from("agent_documents").select("doc_type, notes").eq("agent_id", agent.id),
        supabase.from("agent_bank_accounts").select("id").eq("agent_id", agent.id).eq("is_current", true),
      ]);
      setInfo({
        tasks: (tk.data as unknown as TaskRow[]) || [],
        areas: ar.count || 0,
        docs: ((dc.data as { doc_type: string; notes: string | null }[]) || []).map((d) => d.doc_type + (d.notes || "")),
        bank: !!bk.data?.length,
      });
    })();
  }, [ok, agent, router]);

  // Check again when the agent comes back to the app (approval may have happened).
  useEffect(() => {
    const f = () => reload();
    window.addEventListener("focus", f);
    return () => window.removeEventListener("focus", f);
  }, [reload]);

  if (!ok || !agent || !info) return <Loading />;

  const paused = agent.status === "paused" || agent.status === "removed";
  const fix = (href: string) => <>{t("stillNeeded")} <Link href={href} className="font-semibold text-pine underline">{t("addNow")}</Link></>;
  const has = (k: string) => info.docs.includes(k);
  const tag = (s: string): [TKey, "green" | "sand" | "red"] =>
    s === "pending" ? ["waitingApproval", "sand"] : s === "refused" ? ["refused", "red"] : ["readyOnce", "green"];

  return (
    <Screen title={t("statusTitle")} right={<LangSwitch />}
      footer={<ButtonLink href="/join/profile/" kind="secondary">{t("editApplication")}</ButtonLink>}>
      <Card className={paused ? "border-[#e2b8af] bg-blush" : "border-sage bg-mint"}>
        <div className="flex items-center gap-3">
          <span className={paused ? "text-ember" : "text-pine"}><Icon name="clock" size={26} /></span>
          <div>
            <div className="text-[17px] font-bold">{paused ? t("paused") : t("underReview")}</div>
            <div className="text-[13px] text-muted">{paused ? t("pausedSub") : t("underReviewSub")}</div>
          </div>
        </div>
      </Card>
      <Card className="flex flex-col gap-4">
        <Step done label={t("stepPhone")} />
        <Step done={!!agent.photo_path} label={t("stepProfile")} fix={!agent.photo_path && fix("/join/profile/")} />
        <Step done={info.tasks.length > 0} label={t("stepTasks")} fix={!info.tasks.length && fix("/join/tasks/")} />
        <Step done={info.areas > 0} label={t("stepAreas")} fix={!info.areas && fix("/join/areas/")} />
        <Step done={has("nicfront") && has("nicback")} label={t("stepNic")} fix={!(has("nicfront") && has("nicback")) && fix("/join/documents/")} />
        <Step done={has("police_clearance")} label={t("stepPolice")} fix={!has("police_clearance") && fix("/join/documents/")} />
        {seesMoney(agent) && <Step done={info.bank} label={t("stepBank")} fix={!info.bank && fix("/join/documents/")} />}
        <Step done={false} label={t("stepInterview")} />
        <Step done={false} label={t("stepApproved")} />
      </Card>
      {info.tasks.length > 0 && (
        <Card className="flex flex-col gap-2.5">
          <h2 className="text-[17px] font-bold">{t("yourTasks")}</h2>
          {info.tasks.map((r) => {
            const [k, kind] = tag(r.approval_status);
            return (
              <div key={r.task_id} className="flex items-center justify-between gap-2">
                <span>{r.tasks ? pickName(lang, r.tasks.name_en, r.tasks.name_si) : r.task_id}</span>
                <Tag kind={kind}>{t(k)}</Tag>
              </div>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}
