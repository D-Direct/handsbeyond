import { MyRequestsView } from "@/components/hb/AccountView";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  return pageMeta(lang, null, { title: getT(lang)("my_requests.001"), noindex: true });
}

/** My Requests: the signed-in customer's requests (same list as on My account). */
export default function MyRequests({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container">
          <h1 className="fp-title">{t("my_requests.001")}</h1>
          <MyRequestsView />
        </div>
      </section>
    </div>
  );
}
