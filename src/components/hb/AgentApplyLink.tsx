"use client";

import { prefillRequest } from "@/lib/hbEvents";
import { useT } from "@/i18n/client";

export function AgentApplyLink() {
  const t = useT();
  return (
    <a
      href="#request"
      onClick={() => prefillRequest({ category: "agent" })}
      style={{ color: "var(--green)", fontWeight: 700, fontSize: "0.9rem" }}
    >
      {t("components_hb_agentapplylink.001")}
    </a>
  );
}
