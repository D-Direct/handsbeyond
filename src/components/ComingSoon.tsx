import { getT } from "@/i18n/server";
import type { Lang } from "@/i18n/config";

/**
 * "Coming soon" for tasks that aren't running yet (status coming_soon in the
 * admin Tasks tab). Requests are still taken; the team gets back to the person.
 */
export function SoonBadge({ lang, className = "" }: { lang: Lang; className?: string }) {
  return (
    <span className={`inline-block rounded-full border border-clay bg-white px-3 py-1 text-xs font-semibold text-ink ${className}`}>
      {getT(lang)("components_comingsoon.001")}
    </span>
  );
}

export function SoonNote({ lang, className = "" }: { lang: Lang; className?: string }) {
  return (
    <p className={`rounded-xl bg-mint px-3 py-2 text-sm font-semibold text-forest ${className}`}>{getT(lang)("components_comingsoon.002")}</p>
  );
}
