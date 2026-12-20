import { ResetPasswordForm } from "@/components/hb/ResetPasswordForm";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  return pageMeta(lang, null, { title: getT(lang)("reset_password.001"), noindex: true });
}

export default function ResetPassword({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container acct-narrow">
          <h1 className="fp-title">{t("reset_password.001")}</h1>
          <ResetPasswordForm />
        </div>
      </section>
    </div>
  );
}
