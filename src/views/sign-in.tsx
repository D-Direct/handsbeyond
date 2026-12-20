import { SignInForm } from "@/components/hb/SignInForm";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, null, { title: t("sign_in.001"), description: t("sign_in.002"), noindex: true });
}

export default function SignIn({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container acct-narrow">
          <h1 className="fp-title">{t("sign_in.003")}</h1>
          <p className="lead fp-lead">{t("sign_in.004")}</p>
          <SignInForm />
        </div>
      </section>
    </div>
  );
}
