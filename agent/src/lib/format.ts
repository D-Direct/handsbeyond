import type { Lang } from "./types";

const TZ = "Asia/Colombo";
const locale = (lang: Lang) => (lang === "si" ? "si-LK" : "en-GB");

export function money(n: number | null | undefined): string {
  const v = Number(n || 0);
  return "LKR " + v.toLocaleString("en-LK", { maximumFractionDigits: 0 });
}

export function when(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString(locale(lang), {
    timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
  });
}

export function day(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(locale(lang), { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
}

export function time(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString(locale(lang), { timeZone: TZ, hour: "numeric", minute: "2-digit" });
}

/** "2h 15m" left until a time, or "" if passed. */
export function timeLeft(iso: string | null | undefined): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "";
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
}

/** Straight-line distance in metres between two map points. */
export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000, rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

/** Is this time more than `hours` hours away? */
export function startsInMoreThan(iso: string, hours: number) {
  return new Date(iso).getTime() - Date.now() > hours * 3600 * 1000;
}
