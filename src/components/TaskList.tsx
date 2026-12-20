import Link from "next/link";
import type { Group } from "@/data/services";
import { priceTypeLabel } from "@/data/services";
import { priceLabel } from "@/data/price";
import { SoonBadge } from "./ComingSoon";
import { PriceEstimate } from "./Currency";

export function TaskList({ group }: { group: Group }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {group.tasks.map((t) => (
        <li key={t.slug}>
          <Link
            href={`/services/${group.slug}/${t.slug}/`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 transition hover:border-leaf"
          >
            <span>
              <span className="block font-semibold">{t.name}{t.comingSoon && <SoonBadge className="ml-2 align-middle" />}</span>
              <span className="text-sm text-muted">{t.summary}</span>
            </span>
            <span className="text-right">
              <span className="block font-semibold">{priceLabel(t)}</span>
              {t.priceType !== "quote" && <PriceEstimate lkr={t.price} bare className="block text-xs text-muted" />}
              <span className="text-xs text-muted">{priceTypeLabel[t.priceType]} · sample</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
