"use client";

import Link from "next/link";
import { useState } from "react";
import { ReportButton } from "./ReportButton";

const links = [
  { href: "/#services", label: "Services" },
  { href: "/#how", label: "How it works" },
  { href: "/#trust", label: "Door-Code Safety" },
  { href: "/#pricing", label: "Sample Prices" },
  { href: "/#faqs", label: "FAQs" },
];

/** Site header (every page). */
export function SiteHeader() {
  const [menu, setMenu] = useState(false);
  const close = () => setMenu(false);
  return (
    <div className="hb contents">
      <header>
        <div className="container nav">
          <Link className="brand" href="/">
            HANDS<span>BEYOND</span>
            <small>TRUSTED LOCAL HELP · SRI LANKA</small>
          </Link>
          <nav className="nav-links" aria-label="Main">
            {links.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="nav-actions">
            <ReportButton className="btn btn-outline btn-sm">Sample report</ReportButton>
            <Link className="btn btn-primary btn-sm" href="/#request">
              Request help ↗
            </Link>
          </div>
          <button className="menu-toggle" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            ☰
          </button>
        </div>
        <nav className={`mobile-menu${menu ? " show" : ""}`} aria-label="Mobile">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={close}>
              {l.label}
            </Link>
          ))}
          <Link className="btn btn-primary" href="/#request" onClick={close}>
            Request help ↗
          </Link>
        </nav>
      </header>
    </div>
  );
}
