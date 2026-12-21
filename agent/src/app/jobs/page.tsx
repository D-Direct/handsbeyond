"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase, errorText } from "@/lib/supabase";
import { useLang, pickName } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { isLapsed, useJobs, tabOf } from "@/lib/jobs";
import { money, when, timeLeft } from "@/lib/format";
import { seesMoney, type MyJob, type OpenJob } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { Card, Loading, Notice, Screen, Tag, useGuard } from "@/components/ui";

type Tab = "new" | "upcoming" | "now" | "past";

function JobCard({ href, title, place, at, earn, badge }: { href: string; title: string; place: string; at: string; earn?: string; badge?: React.ReactNode }) {
  const { t } = useLang();
  return (
    <Link href={href} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4 text-ink">
      <div className="flex items-center justify-between gap-2"><span className="text-[17px] font-bold">{title}</span>{badge}</div>
      {place && <div className="flex items-center gap-2 text-sm text-muted"><Icon name="pin" size={18} />{place}</div>}
      <div className="flex items-center gap-2 text-sm text-muted"><Icon name="cal" size={18} />{at}</div>
      {earn !== undefined && (
        <div className="flex items-center justify-between border-t border-line pt-2.5">
          <span className="text-sm text-muted">{t("youEarn")}</span>
          <span className="text-[17px] font-bold text-forest">{earn}</span>
        </div>
      )}
    </Link>
  );
}

export default function Jobs() {
  const ok = useGuard("approved");
  const { t, lang } = useLang();
  const { agent, reload: reloadAgent } = useSession();
  const { mine, open, err, reload } = useJobs(ok);
  const [tab, setTab] = useState<Tab>("new");
  const [switching, setSwitching] = useState(false);
  const [swErr, setSwErr] = useState("");

  if (!ok || !agent || mine === null) return <Screen tabs><Loading /></Screen>;
  const showMoney = seesMoney(agent);

  async function toggleAvailable() {
    if (!agent) return;
    setSwitching(true);
    setSwErr("");
    const { error } = await supabase.from("agents").update({ available: !agent.available }).eq("id", agent.id);
    if (error) setSwErr(errorText(error));
    await reloadAgent();
    await reload();
    setSwitching(false);
  }

  const byTab = (x: Tab) => mine.filter((j) => tabOf(j) === x);
  const counts: Record<Tab, number> = { new: byTab("new").length + open.length, upcoming: byTab("upcoming").length, now: byTab("now").length, past: byTab("past").length };
  const name = (j: MyJob | OpenJob) => pickName(lang, j.task_name_en, j.task_name_si);
  const place = (j: MyJob | OpenJob) => [j.town_name, j.district_name].filter(Boolean).join(", ");
  const list = byTab(tab);
  const past = tab === "past" ? [...list].reverse() : list;
  const empty = { new: "noNew", upcoming: "noUpcoming", now: "noNow", past: "noPast" } as const;

  const myBadge = (j: MyJob) => {
    if (j.offer_response === "counter_offer" && !j.is_mine) return <Tag kind="sand">{t("waitingCustomer")}</Tag>;
    if (isLapsed(j)) return <Tag kind="grey">{t("timeUpTag")}</Tag>;
    if (j.offer_response === "waiting") {
      const left = timeLeft(j.reply_by);
      return left ? <Tag kind="sand">{t("replyIn", { t: left })}</Tag> : null;
    }
    if (j.status === "done") return <Tag kind="sand">{t("waitingConfirm")}</Tag>;
    if (j.status === "closed") return <Tag kind="green">{t("closed")}</Tag>;
    if (j.status === "disputed") return <Tag kind="red">{t("disputed")}</Tag>;
    if (!j.is_mine && j.offer_response === "declined") return <Tag kind="grey">{t("reqDeclined")}</Tag>;
    if (j.status === "cancelled" || !j.is_mine) return <Tag kind="grey">{t("cancelled")}</Tag>;
    return null;
  };

  return (
    <Screen title={t("jobs")} tabs right={
      <button type="button" onClick={reload} aria-label={t("refresh")} className="flex h-11 w-11 items-center justify-center text-muted"><Icon name="refresh" /></button>
    }>
      <Card className="flex items-center justify-between gap-3 py-3">
        <div>
          <div className="font-bold">{agent.available ? t("available") : t("notAvailable")}</div>
        </div>
        <button type="button" role="switch" aria-checked={agent.available} aria-label={t("available")} disabled={switching} onClick={toggleAvailable}
          className={`relative h-[30px] w-[52px] shrink-0 rounded-full transition ${agent.available ? "bg-pine" : "bg-edge"}`}>
          <span className={`absolute top-[3px] h-6 w-6 rounded-full bg-white transition-all ${agent.available ? "left-[25px]" : "left-[3px]"}`} />
        </button>
      </Card>
      {swErr && <Notice kind="error">{swErr}</Notice>}

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5" role="tablist">
        {(["new", "upcoming", "now", "past"] as Tab[]).map((x) => (
          <button key={x} type="button" role="tab" aria-selected={tab === x} onClick={() => setTab(x)}
            className={`inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-sm ${tab === x ? "border-pine bg-mint font-semibold text-forest" : "border-edge bg-white"}`}>
            {t(x === "new" ? "tabNew" : x === "upcoming" ? "tabUpcoming" : x === "now" ? "tabNow" : "tabPast")}
            {x !== "past" && counts[x] > 0 ? ` (${counts[x]})` : ""}
          </button>
        ))}
      </div>

      {err && <Notice kind="error">{err}</Notice>}

      {past.map((j) => (
        <JobCard key={j.booking_id} href={`/job/?id=${j.booking_id}`} title={name(j)} place={place(j)} at={when(j.scheduled_start, lang)}
          earn={showMoney ? money(j.offer_response === "counter_offer" && j.proposed_amount ? j.proposed_amount * (1 - j.commission_pct / 100) : j.you_earn) : undefined} badge={myBadge(j)} />
      ))}

      {tab === "new" && open.map((j) => (
        <JobCard key={j.booking_id} href={`/job/?id=${j.booking_id}&open=1`} title={name(j)} place={place(j)} at={when(j.scheduled_start, lang)}
          earn={showMoney ? money(j.you_earn) : undefined} badge={<Tag kind="green">{t("openJob")}</Tag>} />
      ))}

      {counts[tab] === 0 && <p className="py-6 text-center text-sm text-muted">{t(empty[tab])}</p>}
      {tab === "new" && open.length > 0 && <p className="text-center text-[13px] text-muted">{t("openJobNote")}</p>}
    </Screen>
  );
}
