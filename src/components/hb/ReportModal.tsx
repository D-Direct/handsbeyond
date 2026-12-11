"use client";

import { useEffect, useState } from "react";

/** Sample visit report pop-up (opened from the header, hero and trust section). */
export function ReportModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("hb:open-report", show);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("hb:open-report", show);
      window.removeEventListener("keydown", esc);
    };
  }, []);

  return (
    <div className="hb contents">
      <div
        className={`modal-backdrop${open ? " open" : ""}`}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        role="dialog"
        aria-modal="true"
        aria-label="Sample visit report"
        hidden={!open}
      >
        <div className="modal-box">
          <div className="modal-head">
            <div>
              <span className="badge-verified">✓ Confirmed &amp; payment released</span>
              <h3 style={{ margin: "6px 0 0", fontFamily: "var(--serif)", fontSize: "1.5rem" }}>Sample Visit Report #HB-1042</h3>
            </div>
            <button className="close-modal" type="button" aria-label="Close" onClick={() => setOpen(false)}>
              ✕
            </button>
          </div>
          <p className="muted" style={{ fontSize: "0.86rem", marginBottom: 12 }}>
            <strong>Task:</strong> Monthly Parent Check-In &amp; Garden Inspection · <strong>Location:</strong> Kandy · <strong>Agent:</strong> Nimal J. (Door Code #4829 verified at 10:32 AM)
          </p>
          <div className="report-photos">
            <div className="report-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- static site: plain image */}
              <img src="/images/hero-caregiver-960.webp" alt="Medication and wellness check" loading="lazy" />
              <span>10:35 AM · Arrival &amp; meds organized</span>
            </div>
            <div className="report-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- static site: plain image */}
              <img src="/images/hero-delivery-960.webp" alt="Home exterior and garden check" loading="lazy" />
              <span>11:40 AM · Veranda swept &amp; gate locked</span>
            </div>
          </div>
          <ul className="preview-list" style={{ margin: "12px 0 18px" }}>
            <li>Verified door code #4829 with Mrs. Perera; both parents in good spirits.</li>
            <li>Collected the 30-day prescription from the pharmacy (receipt attached).</li>
            <li>Cleared rainwater gutters ahead of afternoon rain and tested front porch light.</li>
          </ul>
          <button className="btn btn-primary" style={{ width: "100%" }} type="button" onClick={() => setOpen(false)}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
