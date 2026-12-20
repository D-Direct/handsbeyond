import Link from "next/link";
import { getT } from "@/i18n/server";
import type { Lang } from "@/i18n/config";

/** Site footer (every page). */
export function SiteFooter({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const h = t.href;
  return (
    <div className="hb contents">
      <footer>
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand">
                {/* eslint-disable-next-line @next/next/no-img-element -- static site: SVG logo */}
                <img src="/brand/hands-beyond-logo-white.svg" alt={t("components_hb_sitefooter.001")} width={1200} height={270} loading="lazy" />
              </div>
              <p style={{ maxWidth: 290, marginTop: 14 }}>{t("components_hb_sitefooter.002")}</p>
            </div>
            <div>
              <div className="footer-title">{t("services_group_task.003")}</div>
              <div className="footer-links">
                <Link href={h("/services/look-after-family/")}>{t("components_hb_sitefooter.003")}</Link>
                <Link href={h("/services/look-after-my-home/")}>{t("components_hb_sitefooter.004")}</Link>
                <Link href={h("/services/manage-my-property/")}>{t("components_hb_sitefooter.005")}</Link>
                <Link href={h("/services/")}>{t("components_hb_sitefooter.006")}</Link>
              </div>
            </div>
            <div>
              <div className="footer-title">{t("components_hb_sitefooter.007")}</div>
              <div className="footer-links">
                <Link href={h("/how-it-works/")}>{t("how_it_works.001")}</Link>
                <Link href={h("/trust-and-safety/")}>{t("components_hb_sitefooter.008")}</Link>
                <Link href={h("/pricing/")}>{t("pricing.001")}</Link>
                <Link href={h("/faq/")}>{t("components_hb_sitefooter.009")}</Link>
              </div>
            </div>
            <div>
              <div className="footer-title">{t("components_hb_sitefooter.010")}</div>
              <div className="footer-links">
                <Link href={h("/register-interest/")}>{t("register_interest.003")}</Link>
                <Link href={h("/join-as-an-agent/")}>{t("join_as_an_agent.001")}</Link>
                <Link href={h("/services/urgent-help/")}>{t("components_hb_sitefooter.011")}</Link>
              </div>
            </div>
          </div>
          <div className="copyright">
            {t.rich("components_hb_sitefooter.012", {
              span: (c) => <span>{c}</span>,
              Link: (c, i) => <Link href={h(i === 0 ? "/privacy/" : "/contact/")}>{c}</Link>,
            })}
          </div>
        </div>
      </footer>
    </div>
  );
}
