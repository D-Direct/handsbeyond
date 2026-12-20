import { JobView } from "@/components/hb/JobView";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  return pageMeta(lang, null, { title: getT(lang)("account_job.001"), noindex: true });
}

/** One request: /account/job/?id=<booking id>. */
export default function Job({ lang }: { lang: Lang }) {
  void lang;
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container job-page">
          <JobView />
        </div>
      </section>
    </div>
  );
}
