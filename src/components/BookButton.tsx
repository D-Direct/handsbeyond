import Link from "next/link";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import type { Lang } from "@/i18n/config";

/**
 * The only place that decides whether booking is shown.
 * Booking OFF (default): shows "Register interest" instead, or nothing if hideWhenOff.
 * Booking ON: shows "Book" and links to the booking page.
 */
export function BookButton({
  lang,
  task,
  label,
  hideWhenOff = false,
  className = "",
}: {
  lang: Lang;
  task?: string;
  label?: string;
  hideWhenOff?: boolean;
  className?: string;
}) {
  const t = getT(lang);
  const base =
    "inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold transition " +
    className;
  if (site.bookingEnabled) {
    const href = task ? `${site.bookingPath}/?task=${task}` : `${site.bookingPath}/`;
    return (
      <Link href={t.href(href)} className={`${base} bg-pine text-white hover:bg-leaf`}>
        {label ?? t("components_bookbutton.001")}
      </Link>
    );
  }
  if (hideWhenOff) return null;
  const href = task ? `/register-interest/?task=${task}` : "/register-interest/";
  return (
    <Link href={t.href(href)} className={`${base} bg-pine text-white hover:bg-leaf`}>
      {t("register_interest.003")}
    </Link>
  );
}

/** Small notice shown where booking would be, while booking is off. */
export function ComingSoonNote({ lang, className = "" }: { lang: Lang; className?: string }) {
  if (site.bookingEnabled) return null;
  return <p className={`text-sm text-muted ${className}`}>{getT(lang)("components_bookbutton.002")}</p>;
}
