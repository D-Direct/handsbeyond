"use client";

import { prefillRequest } from "@/lib/hbEvents";

export function AgentApplyLink() {
  return (
    <a
      href="#request"
      onClick={() => prefillRequest({ category: "agent" })}
      style={{ color: "var(--green)", fontWeight: 700, fontSize: "0.9rem" }}
    >
      Apply as an agent →
    </a>
  );
}
