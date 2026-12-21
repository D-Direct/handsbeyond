"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, errorText } from "./supabase";
import type { MyJob, OpenJob } from "./types";

/** My jobs (offers and assigned) plus open jobs I can take. Refreshes when the app comes back into view. */
export function useJobs(enabled: boolean) {
  const [mine, setMine] = useState<MyJob[] | null>(null);
  const [open, setOpen] = useState<OpenJob[]>([]);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([supabase.rpc("agent_my_jobs"), supabase.rpc("agent_open_jobs")]);
    if (a.error || b.error) setErr(errorText(a.error || b.error));
    else setErr("");
    setMine((a.data as MyJob[]) || []);
    setOpen((b.data as OpenJob[]) || []);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load of the job list
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    const timer = window.setInterval(load, 60000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(timer);
    };
  }, [enabled, load]);

  return { mine, open, err, reload: load };
}

/** Which tab a job belongs to. */
/** A waiting offer whose reply time has passed: it can no longer be accepted. */
export function isLapsed(j: Pick<MyJob, "offer_response" | "reply_by"> | null | undefined) {
  return !!j && j.offer_response === "waiting" && !!j.reply_by && new Date(j.reply_by).getTime() <= Date.now();
}

export function tabOf(j: MyJob): "new" | "upcoming" | "now" | "past" {
  if (!j.is_mine) {
    if (isLapsed(j)) return "past";
    if (j.offer_response === "waiting" || j.offer_response === "counter_offer") return "new";
    return "past";
  }
  if (j.status === "confirmed") return "upcoming";
  if (j.status === "on_the_way" || j.status === "in_progress") return "now";
  return "past";
}
