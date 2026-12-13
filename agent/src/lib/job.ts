"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, errorText } from "./supabase";
import type { JobDetails, MyJob, OpenJob } from "./types";

export type JobData = {
  job: MyJob | null;
  openJob: OpenJob | null;
  details: JobDetails | null;
  events: { event: string; created_at: string }[];
  receipts: { id: string; amount: number; shop_name: string | null; created_at: string }[];
  requests: { id: string; amount: number; note: string; status: string; created_at: string }[];
  photos: { id: string; kind: string; file_path: string; taken_at: string }[];
  itemBudget: number;
  waitMinutes: number;
  earning: { agreed_price: number; commission_pct: number; commission_amount: number; tip: number; item_reimbursement: number; cancellation_share: number; adjustment: number; net_amount: number; status: string } | null;
  report: { notes: string | null; started_at: string | null; finished_at: string | null } | null;
};

/** Everything one job screen needs. */
export function useJob(id: string | null) {
  const [data, setData] = useState<JobData | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    const [mine, open] = await Promise.all([supabase.rpc("agent_my_jobs"), supabase.rpc("agent_open_jobs")]);
    if (mine.error) setErr(errorText(mine.error));
    const job = ((mine.data as MyJob[]) || []).find((j) => j.booking_id === id) || null;
    const openJob = job ? null : ((open.data as OpenJob[]) || []).find((j) => j.booking_id === id) || null;
    let rest: Omit<JobData, "job" | "openJob"> = {
      details: null, events: [], receipts: [], requests: [], photos: [], itemBudget: 0, waitMinutes: 15, earning: null, report: null,
    };
    if (job?.is_mine) {
      const [d, ev, rc, rq, ph, pl, tk, ea, vr] = await Promise.all([
        supabase.rpc("agent_job_details", { p_booking: id }),
        supabase.from("booking_events").select("event, created_at").eq("booking_id", id).order("created_at"),
        supabase.from("receipts").select("id, amount, shop_name, created_at").eq("booking_id", id).order("created_at"),
        supabase.from("budget_requests").select("id, amount, note, status, created_at").eq("booking_id", id).order("created_at"),
        supabase.from("booking_photos").select("id, kind, file_path, taken_at").eq("booking_id", id).order("taken_at"),
        supabase.from("booking_price_lines").select("line_type, amount, status").eq("booking_id", id),
        supabase.from("tasks").select("nobody_home_wait_minutes").eq("id", job.task_id).maybeSingle(),
        supabase.from("agent_earnings").select("agreed_price, commission_pct, commission_amount, tip, item_reimbursement, cancellation_share, adjustment, net_amount, status").eq("booking_id", id).maybeSingle(),
        supabase.from("visit_reports").select("notes, started_at, finished_at").eq("booking_id", id).maybeSingle(),
      ]);
      const lines = (pl.data as { line_type: string; amount: number; status: string }[]) || [];
      rest = {
        details: ((d.data as JobDetails[]) || [])[0] || null,
        events: (ev.data as JobData["events"]) || [],
        receipts: (rc.data as JobData["receipts"]) || [],
        requests: (rq.data as JobData["requests"]) || [],
        photos: (ph.data as JobData["photos"]) || [],
        itemBudget: lines.filter((l) => (l.line_type === "item_budget" || l.line_type === "extra_item_budget") && l.status !== "refunded")
          .reduce((s, l) => s + Number(l.amount), 0),
        waitMinutes: (tk.data?.nobody_home_wait_minutes as number) || 15,
        earning: (ea.data as JobData["earning"]) || null,
        report: (vr.data as JobData["report"]) || null,
      };
    }
    setData({ job, openJob, ...rest });
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load the job when the id is known
    load();
  }, [load]);

  return { data, err, reload: load };
}
