"use client";

import { prefillRequest } from "@/lib/hbEvents";

export function UrgentLink() {
  return (
    <a className="urgent-link" href="#request" onClick={() => prefillRequest({ category: "urgent", details: "URGENT: " })}>
      Request urgent help →
    </a>
  );
}
