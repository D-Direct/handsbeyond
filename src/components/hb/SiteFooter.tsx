import Link from "next/link";

/** Site footer (every page). */
export function SiteFooter() {
  return (
    <div className="hb contents">
      <footer>
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand">
                {/* eslint-disable-next-line @next/next/no-img-element -- static site: SVG logo */}
                <img src="/brand/hands-beyond-logo-white.svg" alt="Hands Beyond – trusted local help" width={1152} height={243} loading="lazy" />
              </div>
              <p style={{ maxWidth: 290, marginTop: 14 }}>
                Trusted, screened local help for the people and places you care about in Sri Lanka.
              </p>
            </div>
            <div>
              <div className="footer-title">Services</div>
              <div className="footer-links">
                <Link href="/services/look-after-family/">Look after family</Link>
                <Link href="/services/look-after-my-home/">Look after my home</Link>
                <Link href="/services/manage-my-property/">Manage my property</Link>
                <Link href="/services/">Paperwork &amp; errands</Link>
              </div>
            </div>
            <div>
              <div className="footer-title">Trust &amp; Info</div>
              <div className="footer-links">
                <Link href="/how-it-works/">How it works</Link>
                <Link href="/trust-and-safety/">Door-code safety</Link>
                <Link href="/pricing/">Sample prices</Link>
                <Link href="/faq/">FAQs</Link>
              </div>
            </div>
            <div>
              <div className="footer-title">Get Involved</div>
              <div className="footer-links">
                <Link href="/register-interest/">Register interest</Link>
                <Link href="/join-as-an-agent/">Join as an agent</Link>
                <Link href="/services/urgent-help/">Urgent help desk</Link>
              </div>
            </div>
          </div>
          <div className="copyright">
            <span>© 2026 HandsBeyond. Sample prices shown until full district booking opens.</span>
            <span>
              <Link href="/privacy/">Privacy</Link> · <Link href="/contact/">Contact</Link>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
