import { AccountView } from "@/components/hb/AccountView";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  return pageMeta(lang, null, { title: getT(lang)("account.001"), noindex: true });
}

export default function Account({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container">
          <h1 className="fp-title">{t("account.001")}</h1>
          <AccountView />
        </div>
      </section>
    </div>
  );
}
