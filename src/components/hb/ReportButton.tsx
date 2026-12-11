"use client";

import { openReport } from "@/lib/hbEvents";

/** Any button that opens the sample visit report pop-up. */
export function ReportButton({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <button className={className} type="button" onClick={openReport}>
      {children}
    </button>
  );
}
