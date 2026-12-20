"use client";

import { prefillRequest } from "@/lib/hbEvents";
import { useT } from "@/i18n/client";

export function UrgentLink() {
  const t = useT();
  return (
    <a className="urgent-link" href="#request" onClick={() => prefillRequest({ category: "urgent", details: "URGENT: " })}>
      {t("components_hb_urgentlink.001")}
    </a>
  );
}
