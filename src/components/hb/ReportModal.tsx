"use client";

import { useEffect, useState } from "react";
import { useT } from "@/i18n/client";

/** Sample visit report pop-up (opened from the header, hero and trust section). */
export function ReportModal() {
  const t = useT();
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
        aria-label={t("components_hb_reportmodal.001")}
        hidden={!open}
      >
        <div className="modal-box">
          <div className="modal-head">
            <div>
              {t.rich("components_hb_reportmodal.002", { span: (c) => <span className="badge-verified">{c}</span> })}
              <h3 style={{ margin: "6px 0 0", fontFamily: "var(--serif)", fontSize: "1.5rem" }}>{t("components_hb_reportmodal.003")}</h3>
            </div>
            <button className="close-modal" type="button" aria-label={t("components_howitworkssteps.007")} onClick={() => setOpen(false)}>
              ✕
            </button>
          </div>
          <p className="muted" style={{ fontSize: "0.86rem", marginBottom: 12 }}>
            {t.rich("components_hb_reportmodal.004")}
          </p>
          <div className="report-photos">
            <div className="report-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- static site: plain image */}
              <img src="/images/hero-caregiver-960.webp" alt={t("components_hb_reportmodal.006")} loading="lazy" />
              {t.rich("components_hb_reportmodal.005", { span: (c) => <span>{c}</span> })}
            </div>
            <div className="report-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- static site: plain image */}
              <img src="/images/hero-delivery-960.webp" alt={t("components_hb_reportmodal.008")} loading="lazy" />
              {t.rich("components_hb_reportmodal.007", { span: (c) => <span>{c}</span> })}
            </div>
          </div>
          <ul className="preview-list" style={{ margin: "12px 0 18px" }}>
            <li>{t("components_hb_reportmodal.009")}</li>
            <li>{t("components_hb_reportmodal.010")}</li>
            <li>{t("components_hb_reportmodal.011")}</li>
          </ul>
          <button className="btn btn-primary" style={{ width: "100%" }} type="button" onClick={() => setOpen(false)}>
            {t("components_hb_reportmodal.012")}
          </button>
        </div>
      </div>
    </div>
  );
}
