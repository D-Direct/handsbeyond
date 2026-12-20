"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/session";
import { isConfigured } from "@/lib/supabase";
import { Loading, NotConfigured } from "@/components/ui";
import { canWork } from "@/lib/types";

/** Start page: sends the agent to the right screen. */
export default function Home() {
  const { ready, session, agent } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (!ready || !isConfigured) return;
    if (!session) router.replace("/login/");
    else if (!agent) router.replace("/join/profile/");
    else if (!canWork(agent)) router.replace("/status/");
    else router.replace("/jobs/");
  }, [ready, session, agent, router]);
  if (!isConfigured) return <NotConfigured />;
  return <Loading />;
}
