"use client";

import Link from "next/link";
import { useState } from "react";
import { ReportButton } from "./ReportButton";
import { useAuth } from "@/lib/useAuth";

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
        <div className={`container nav${user ? " signed-in" : ""}`}>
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
            {userLinks.map((l) => (
              <Link key={l.href} className="nav-account" href={l.href}>
                {l.label}
              </Link>
            ))}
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
        <nav className={`mobile-menu${user ? " signed-in" : ""}${menu ? " show" : ""}`} aria-label="Mobile">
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
          <Link href={account.href} onClick={close}>
            {account.label}
          </Link>
          <Link className="btn btn-primary" href="/#services" onClick={close}>
            Request help ↗
          </Link>
        </nav>
      </header>
    </div>
  );
}
