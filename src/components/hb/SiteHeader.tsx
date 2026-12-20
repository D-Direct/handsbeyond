"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReportButton } from "./ReportButton";
import { CurrencyPicker } from "@/components/Currency";
import { useAuth } from "@/lib/useAuth";
import { openOtherApp, otherAppRole } from "@/lib/otherApps";

const links = [
  { href: "/#services", label: "Services" },
  { href: "/#how", label: "How it works" },
  { href: "/#trust", label: "Door-Code Safety" },
  { href: "/#pricing", label: "Sample Prices", guestOnly: true },
  { href: "/#faqs", label: "FAQs" },
];

/** Site header (every page). */
export function SiteHeader() {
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
  const appLink = role ? { label: role === "admin" ? "Admin" : "Agent app", open: () => void openOtherApp(role) } : null;
  // Signed-in users don't need the sample price and sample report shortcuts.
  const navLinks = links.filter((l) => !(user && l.guestOnly));
  const account = user ? { href: "/account/", label: "My account" } : { href: "/sign-in/", label: "Sign in" };
  // Signed-in shortcuts to parts of My account.
  const userLinks = user
    ? [
        { href: "/my-requests/", label: "My Requests" },
        { href: "/family-and-places/", label: "Family & Places" },
      ]
    : [];
  return (
    <div className="hb contents">
      <header>
        <div className={`container nav${user ? " signed-in" : ""}${appLink ? " has-app" : ""}`}>
          <Link className="brand" href="/" aria-label="Hands Beyond home">
            {/* eslint-disable-next-line @next/next/no-img-element -- static site: SVG logo */}
            <img src="/brand/hands-beyond-logo.svg" alt="Hands Beyond – trusted local help" width={1200} height={270} />
          </Link>
          <nav className="nav-links" aria-label="Main">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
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
            <CurrencyPicker id="currency-top" />
            <Link className="nav-account" href={account.href}>
              {account.label}
            </Link>
            {!user && <ReportButton className="btn btn-outline btn-sm">Sample report</ReportButton>}
            <Link className="btn btn-primary btn-sm" href="/#services">
              Request help ↗
            </Link>
          </div>
          <button className="menu-toggle" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            ☰
          </button>
        </div>
        <nav className={`mobile-menu${user ? " signed-in" : ""}${appLink ? " has-app" : ""}${menu ? " show" : ""}`} aria-label="Mobile">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} onClick={close}>
              {l.label}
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
          <CurrencyPicker id="currency-mobile" className="currency-pick-mobile" />
          <Link className="btn btn-primary" href="/#services" onClick={close}>
            Request help ↗
          </Link>
        </nav>
      </header>
    </div>
  );
}
