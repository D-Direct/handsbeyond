import { AgentApplyForm } from "@/components/hb/AgentApplyForm";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/apply/", { title: t("apply.001"), description: t("apply.002") });
}

/** Short agent recruitment page for social ads and flyer QR codes: handsbeyond.com/apply (and /si/apply/, /ta/apply/). */
export default function Apply({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container acct-narrow">
          <p className="eyebrow">{t("apply.003")}</p>
          <h1 className="fp-title">{t("apply.001")}</h1>
          <p className="muted" style={{ margin: "0 0 20px" }}>
            {t("apply.004")}
          </p>
          <AgentApplyForm />
        </div>
      </section>
    </div>
  );
}
