"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReportButton } from "./ReportButton";
import { CurrencyPicker } from "@/components/Currency";
import { useAuth } from "@/lib/useAuth";
import { openOtherApp, otherAppRole } from "@/lib/otherApps";
import { useT } from "@/i18n/client";
import type { TextKey } from "@/i18n/format";
import { LanguageSwitcher } from "./LanguageSwitcher";

const links: { href: string; label: TextKey; guestOnly?: boolean }[] = [
  { href: "/#services", label: "services_group_task.003" },
  { href: "/#how", label: "how_it_works.001" },
  { href: "/#trust", label: "components_hb_siteheader.001" },
  { href: "/#pricing", label: "components_hb_siteheader.002", guestOnly: true },
  { href: "/#faqs", label: "components_hb_sitefooter.009" },
];

/** Site header (every page). */
export function SiteHeader() {
  const t = useT();
  const [menu, setMenu] = useState(false);
  const close = () => setMenu(false);
  const { user } = useAuth();
  // Admins and agents get a link to their own app (opens it already signed in).
  const [appRole, setAppRole] = useState<{ id: string; role: "admin" | "agent" } | null>(null);
  useEffect(() => {
    if (!user) return;
    let live = true;
    otherAppRole().then((role) => {
      if (live) setAppRole(role ? { id: user.id, role } : null);
    });
    return () => {
      live = false;
    };
  }, [user]);
  const role = user && appRole?.id === user.id ? appRole.role : null;
  const appLink = role ? { label: role === "admin" ? t("components_hb_siteheader.003") : t("components_hb_siteheader.004"), open: () => void openOtherApp(role) } : null;
  // Signed-in users don't need the sample price and sample report shortcuts.
  const navLinks = links.filter((l) => !(user && l.guestOnly));
  const account = user ? { href: t.href("/account/"), label: t("account.001") } : { href: t.href("/sign-in/"), label: t("sign_in.001") };
  // Signed-in shortcuts to parts of My account.
  const userLinks = user
    ? [
        { href: t.href("/my-requests/"), label: t("my_requests.001") },
        { href: t.href("/family-and-places/"), label: t("family_and_places.001") },
      ]
    : [];
  return (
    <div className="hb contents">
      <header>
        <div className={`container nav${user ? " signed-in" : ""}${appLink ? " has-app" : ""}${t.lang !== "en" ? " long-words" : ""}`}>
          <Link className="brand" href={t.href("/")} aria-label={t("components_hb_siteheader.005")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static site: SVG logo */}
            <img src="/brand/hands-beyond-logo.svg" alt={t("components_hb_sitefooter.001")} width={1200} height={270} />
          </Link>
          <nav className="nav-links" aria-label={t("components_hb_siteheader.006")}>
            {navLinks.map((l) => (
              <Link key={l.href} href={t.href(l.href)}>
                {t(l.label)}
              </Link>
            ))}
          </nav>
          <div className="nav-actions">
            {appLink && (
              <button type="button" className="nav-account nav-app" onClick={appLink.open}>
                {appLink.label}
              </button>
            )}
            {userLinks.map((l) => (
              <Link key={l.href} className="nav-account" href={l.href}>
                {l.label}
              </Link>
            ))}
            <LanguageSwitcher />
            <CurrencyPicker id="currency-top" />
            <Link className="nav-account" href={account.href}>
              {account.label}
            </Link>
            {!user && <ReportButton className="btn btn-outline btn-sm">{t("components_hb_siteheader.008")}</ReportButton>}
            {t.rich("components_hb_siteheader.007", {
              Link: (c) => (
                <Link className="btn btn-primary btn-sm" href={t.href("/#services")}>
                  {c}
                </Link>
              ),
            })}
          </div>
          <button className="menu-toggle" aria-label={t("components_hb_siteheader.009")} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            ☰
          </button>
        </div>
        <nav className={`mobile-menu${user ? " signed-in" : ""}${appLink ? " has-app" : ""}${t.lang !== "en" ? " long-words" : ""}${menu ? " show" : ""}`} aria-label={t("components_hb_siteheader.010")}>
          {navLinks.map((l) => (
            <Link key={l.href} href={t.href(l.href)} onClick={close}>
              {t(l.label)}
            </Link>
          ))}
          {userLinks.map((l) => (
            <Link key={l.href} href={l.href} onClick={close}>
              {l.label}
            </Link>
          ))}
          {appLink && (
            <button type="button" className="nav-app" onClick={appLink.open}>
              {appLink.label}
            </button>
          )}
          <Link href={account.href} onClick={close}>
            {account.label}
          </Link>
          <LanguageSwitcher className="lang-pick-mobile" onPick={close} />
          <CurrencyPicker id="currency-mobile" className="currency-pick-mobile" />
          {t.rich("components_hb_siteheader.007", {
            Link: (c) => (
              <Link className="btn btn-primary" href={t.href("/#services")} onClick={close}>
                {c}
              </Link>
            ),
          })}
        </nav>
      </header>
    </div>
  );
}
