import { getT } from "@/i18n/server";
import type { Lang } from "@/i18n/config";

const small = { fontSize: "0.82rem", color: "var(--muted)" } as const;

/** Sample welcome message the family receives before a visit. */
export function FamilyAlert({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <div className="phone-card">
      <div className="sms-header">{t.rich("components_hb_familyalert.001", { span: (c) => <span className="eyebrow">{c}</span> })}</div>
      <div className="sms-bubble">
        <p style={{ ...small, marginBottom: 6 }}>{t.rich("components_hb_familyalert.002")}</p>
        <p style={{ fontSize: "0.95rem", marginBottom: 8 }}>{t.rich("components_hb_familyalert.003")}</p>
        <div className="door-code-box">
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 700 }}>{t("components_hb_familyalert.004")}</div>
            <div style={{ fontSize: "0.84rem" }}>{t.rich("components_hb_familyalert.005")}</div>
          </div>
          <strong>4829</strong>
        </div>
        <p style={{ ...small, margin: 0 }}>{t("components_hb_familyalert.006")}</p>
      </div>
    </div>
  );
}
