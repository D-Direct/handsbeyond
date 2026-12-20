import Link from "next/link";
import type { Group } from "@/data/services";
import { priceTypeLabel } from "@/data/services";
import { priceLabel } from "@/data/price";
import { SoonBadge } from "./ComingSoon";
import { PriceEstimate } from "./Currency";
import { getT } from "@/i18n/server";
import type { Lang } from "@/i18n/config";

export function TaskList({ lang, group }: { lang: Lang; group: Group }) {
  const tr = getT(lang);
  return (
    <ul className="flex flex-col gap-2.5">
      {group.tasks.map((t) => (
        <li key={t.slug}>
          <Link
            href={tr.href(`/services/${group.slug}/${t.slug}/`)}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 transition hover:border-leaf"
          >
            <span>
              <span className="block font-semibold">{t.name}{t.comingSoon && <SoonBadge lang={lang} className="ml-2 align-middle" />}</span>
              <span className="text-sm text-muted">{t.summary}</span>
            </span>
            <span className="text-right">
              <span className="block font-semibold">{priceLabel(t, tr)}</span>
              {t.priceType !== "quote" && <PriceEstimate lkr={t.price} bare className="block text-xs text-muted" />}
              <span className="text-xs text-muted">{tr(priceTypeLabel[t.priceType])} {tr("components_tasklist.001")}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
