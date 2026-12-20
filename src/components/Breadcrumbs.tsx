import Link from "next/link";
import { site } from "@/config/site";
import { JsonLd } from "./JsonLd";
import { getT } from "@/i18n/server";
import type { Lang } from "@/i18n/config";

/** `href`s are English addresses ("/faq/"); they are turned into this language's addresses here. */
export function Breadcrumbs({ lang, items }: { lang: Lang; items: { name: string; href: string }[] }) {
  const t = getT(lang);
  const all = [{ name: t("components_breadcrumbs.001"), href: "/" }, ...items].map((c) => ({ ...c, href: t.href(c.href) }));
  return (
    <>
      <nav aria-label={t("components_breadcrumbs.002")} className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap gap-1.5">
          {all.map((c, i) => (
            <li key={c.href} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">›</span>}
              {i < all.length - 1 ? (
                <Link href={c.href} className="text-leaf hover:underline">{c.name}</Link>
              ) : (
                <span aria-current="page">{c.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: site.url + c.href })),
        }}
      />
    </>
  );
}
