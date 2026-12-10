import Link from "next/link";
import { site } from "@/config/site";

/**
 * The only place that decides whether booking is shown.
 * Booking OFF (default): shows "Register interest" instead, or nothing if hideWhenOff.
 * Booking ON: shows "Book" and links to the booking page.
 */
export function BookButton({
  task,
  label = "Book this task",
  hideWhenOff = false,
  className = "",
}: {
  task?: string;
  label?: string;
  hideWhenOff?: boolean;
  className?: string;
}) {
  const base =
    "inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold transition " +
    className;
  if (site.bookingEnabled) {
    const href = task ? `${site.bookingPath}/?task=${task}` : `${site.bookingPath}/`;
    return (
      <Link href={href} className={`${base} bg-pine text-white hover:bg-leaf`}>
        {label}
      </Link>
    );
  }
  if (hideWhenOff) return null;
  const href = task ? `/register-interest/?task=${task}` : "/register-interest/";
  return (
    <Link href={href} className={`${base} bg-pine text-white hover:bg-leaf`}>
      Register interest
    </Link>
  );
}

/** Small notice shown where booking would be, while booking is off. */
export function ComingSoonNote({ className = "" }: { className?: string }) {
  if (site.bookingEnabled) return null;
  return (
    <p className={`text-sm text-muted ${className}`}>
      Booking opens soon. Register your interest and we&apos;ll let you know first.
    </p>
  );
}
