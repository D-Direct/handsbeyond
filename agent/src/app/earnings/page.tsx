"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { seesMoney } from "@/lib/types";
import { supabase, errorText } from "@/lib/supabase";
import { useLang, pickName, type TKey } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { money, day } from "@/lib/format";
import { Card, Loading, Notice, Screen, useGuard } from "@/components/ui";

type Earning = {
  id: string; booking_id: string; net_amount: number; tip: number; status: string; created_at: string;
  bookings: { scheduled_start: string; tasks: { name_en: string; name_si: string | null } | null } | null;
};
type Payout = { id: string; period_start: string; period_end: string; total: number; status: string; paid_at: string | null };

const statusKey: Record<string, TKey> = { pending: "earnPending", payable: "earnPayable", on_hold: "earnHold", paid: "earnPaid", cancelled: "earnCancelled" };

/** Monday 00:00 of this week (Sri Lanka time is close enough to the phone's). */
function weekStart() {
  const d = new Date();
  const diff = (d.getDay() + 6) % 7;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - diff);
  return d;
}

export default function Earnings() {
  const ok = useGuard("approved");
  const { t, lang } = useLang();
  const { agent } = useSession();
  const [rows, setRows] = useState<Earning[] | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [err, setErr] = useState("");
  const router = useRouter();
  const hidden = !!agent && !seesMoney(agent);

  // Service Partner staff don't see money: their company is paid instead.
  useEffect(() => {
    if (hidden) router.replace("/jobs/");
  }, [hidden, router]);

  useEffect(() => {
    if (!ok || !agent || hidden) return;
    (async () => {
      const [e, p] = await Promise.all([
        supabase.from("agent_earnings")
          .select("id, booking_id, net_amount, tip, status, created_at, bookings(scheduled_start, tasks(name_en, name_si))")
          .eq("agent_id", agent.id).neq("status", "cancelled").order("created_at", { ascending: false }).limit(50),
        supabase.from("payouts").select("id, period_start, period_end, total, status, paid_at").eq("agent_id", agent.id)
          .eq("status", "sent").order("period_start", { ascending: false }).limit(12),
      ]);
      if (e.error || p.error) setErr(errorText(e.error || p.error));
      setRows((e.data as unknown as Earning[]) || []);
      setPayouts((p.data as Payout[]) || []);
    })();
  }, [ok, agent, hidden]);

  if (!ok || hidden || rows === null) return <Screen title={t("earnings")} tabs><Loading /></Screen>;

  const ws = weekStart().getTime();
  const week = rows.filter((r) => new Date(r.bookings?.scheduled_start || r.created_at).getTime() >= ws);
  const weekTotal = week.reduce((s, r) => s + Number(r.net_amount), 0);
  const tips = week.reduce((s, r) => s + Number(r.tip), 0);
  const waiting = rows.filter((r) => r.status === "pending").length;

  return (
    <Screen title={t("earnings")} tabs>
      <section className="rounded-2xl bg-pine p-4 text-white">
        <div className="text-sm opacity-90">{t("thisWeek")}</div>
        <div className="my-1 text-[34px] font-bold">{money(weekTotal)}</div>
        <div className="text-sm">{t("nextPayout")}</div>
      </section>
      <div className="grid grid-cols-3 gap-2.5">
        <Card className="p-3 text-center"><div className="text-xl font-bold">{week.length}</div><div className="text-xs text-muted">{t("jobsDone")}</div></Card>
        <Card className="p-3 text-center"><div className="text-xl font-bold">{money(tips)}</div><div className="text-xs text-muted">{t("tips")}</div></Card>
        <Card className="p-3 text-center"><div className="text-xl font-bold">{waiting}</div><div className="text-xs text-muted">{t("waitingClose")}</div></Card>
      </div>
      <Card className="px-4 py-1.5">
        <h2 className="pt-2.5 pb-1 text-[17px] font-bold">{t("jobsThisWeek")}</h2>
        {rows.length === 0 && <p className="py-3 text-sm text-muted">{t("noEarnings")}</p>}
        {rows.map((r) => (
          <Link key={r.id} href={`/job/?id=${r.booking_id}`} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0">
            <div>
              <div className="font-semibold">{r.bookings?.tasks ? pickName(lang, r.bookings.tasks.name_en, r.bookings.tasks.name_si) : "—"}</div>
              <div className="text-[13px] text-muted">{day(r.bookings?.scheduled_start, lang)} · {t(statusKey[r.status] || "earnPending")}</div>
            </div>
            <span className="font-bold">{money(r.net_amount)}</span>
          </Link>
        ))}
      </Card>
      <Card className="px-4 py-1.5">
        <h2 className="pt-2.5 pb-1 text-[17px] font-bold">{t("pastPayouts")}</h2>
        {payouts.length === 0 && <p className="py-3 text-sm text-muted">{t("noPayouts")}</p>}
        {payouts.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0">
            <div className="font-semibold">{day(p.paid_at || p.period_end, lang)}</div>
            <span className="font-bold">{money(p.total)}</span>
          </div>
        ))}
      </Card>
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
