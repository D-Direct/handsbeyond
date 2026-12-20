import Link from "next/link";
import { Container } from "@/components/PageIntro";
import { SiteShell } from "@/components/SiteShell";
import { getT } from "@/i18n/server";

/** One "page not found" page for every language (the site has a single 404 page). */
export default function NotFound() {
  const en = getT("en");
  const si = getT("si");
  const ta = getT("ta");
  return (
    <SiteShell lang="en">
      <Container className="py-16">
        <h1 className="text-3xl font-bold">{en("app_not_found.002")}</h1>
        <p className="mt-3 text-muted">{en("app_not_found.003")}</p>
        {en.rich("app_not_found.001", { Link: (c) => <Link href="/" className="mt-6 inline-block font-semibold text-leaf hover:underline">{c}</Link> })}
        <div className="lang-script mt-10 space-y-1 text-sm text-muted">
          <p lang="si">
            {si("app_not_found.003")} {si.rich("app_not_found.001", { Link: (c) => <Link href="/si/" className="font-semibold text-leaf hover:underline">{c}</Link> })}
          </p>
          <p lang="ta">
            {ta("app_not_found.003")} {ta.rich("app_not_found.001", { Link: (c) => <Link href="/ta/" className="font-semibold text-leaf hover:underline">{c}</Link> })}
          </p>
        </div>
      </Container>
    </SiteShell>
  );
}
