import Link from "next/link";
import { footerNav, site } from "@/config/site";
import { allGroups } from "@/data/services";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-16 bg-forest text-white/85">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 text-sm leading-6">Trusted local help in {site.areaServed} for the people and places you care about.</p>
        </div>
        <div>
          <h2 className="mb-2 text-sm font-semibold text-white">Services</h2>
          <ul className="space-y-1.5 text-sm">
            {allGroups.map((g) => (
              <li key={g.slug}>
                <Link href={`/services/${g.slug}/`} className="hover:text-white hover:underline">{g.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-2 text-sm font-semibold text-white">Learn more</h2>
          <ul className="space-y-1.5 text-sm">
            <li><Link href="/how-it-works/" className="hover:text-white hover:underline">How it works</Link></li>
            <li><Link href="/trust-and-safety/" className="hover:text-white hover:underline">Trust &amp; safety</Link></li>
            <li><Link href="/pricing/" className="hover:text-white hover:underline">Sample prices</Link></li>
            <li><Link href="/faq/" className="hover:text-white hover:underline">FAQs</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-2 text-sm font-semibold text-white">Company</h2>
          <ul className="space-y-1.5 text-sm">
            {footerNav.map((n) => (
              <li key={n.href}><Link href={n.href} className="hover:text-white hover:underline">{n.label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-5 py-4 text-xs text-white/70">© {new Date().getFullYear()} {site.name}. Prices shown are examples until booking opens.</p>
      </div>
    </footer>
  );
}
