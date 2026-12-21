import type { Booking, BookingStatus } from "./types";

/** All times are shown in Sri Lanka time, wherever the admin is. */
const TZ = "Asia/Colombo";

export function dateTime(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true,
  }).format(new Date(iso));
}

export function ago(iso: string | null | undefined) {
  if (!iso) return "";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

export function money(n: number | null | undefined) {
  if (n == null) return "";
  return "LKR " + Number(n).toLocaleString("en-LK", { maximumFractionDigits: 0 });
}

/** Straight-line distance in km (same formula as the database). */
export function km(lat1?: number | null, lng1?: number | null, lat2?: number | null, lng2?: number | null) {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return null;
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

export function mapLink(lat: number, lng: number) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function whatsapp(phone: string) {
  const d = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${d.startsWith("0") ? "94" + d.slice(1) : d}`;
}

/** What the admin needs to know about a job, in plain words. */
export type Stage = { label: string; tone: "red" | "sand" | "green" | "grey"; needsAction: boolean };

export function stage(b: Booking): Stage {
  const now = Date.now();
  const open = b.booking_offers.filter((o) => o.response === "waiting");
  // An offer past its reply time counts as "no reply": the job needs someone else.
  const waiting = open.some((o) => !o.reply_by || new Date(o.reply_by).getTime() > now);
  const lapsed = open.length > 0 && !waiting;
  const s: BookingStatus = b.status;
  switch (s) {
    case "requested": return { label: "Needs an agent", tone: "red", needsAction: true };
    case "offered":
      return waiting
        ? { label: "Waiting for agent reply", tone: "sand", needsAction: false }
        : lapsed
          ? { label: "No reply in time: assign again", tone: "red", needsAction: true }
          : { label: "Agent said no: assign again", tone: "red", needsAction: true };
    case "awaiting_customer": return { label: "Agent suggested a price", tone: "red", needsAction: true };
    case "confirmed": return { label: "Agent confirmed", tone: "green", needsAction: false };
    case "on_the_way": return { label: "Agent on the way", tone: "green", needsAction: false };
    case "in_progress": return { label: "Visit in progress", tone: "green", needsAction: false };
    case "done": return { label: "Visit done: waiting for customer", tone: "grey", needsAction: false };
    case "closed": return { label: "Closed", tone: "grey", needsAction: false };
    case "disputed": return { label: "Customer raised an issue", tone: "red", needsAction: true };
    case "cancelled": return { label: "Cancelled", tone: "grey", needsAction: false };
    case "no_agent_found": return b.follow_up_status === "open" || !b.follow_up_status
      ? { label: "Opportunity: follow up", tone: "sand", needsAction: false }
      : { label: "Opportunity", tone: "grey", needsAction: false };
  }
}

/** Jobs that can be offered to an agent (again). */
export function canAssign(b: Booking) {
  return b.status === "requested" || b.status === "offered" || b.status === "awaiting_customer";
}

export const offerWords: Record<string, string> = {
  waiting: "Waiting for reply",
  accepted: "Accepted",
  declined: "Said no",
  counter_offer: "Suggested a price",
  quote: "Sent a quote",
  no_reply: "No reply",
  withdrawn: "Taken back",
};

/** A waiting offer whose reply time has passed. */
export function offerLapsed(o: { response: string; reply_by: string | null }) {
  return o.response === "waiting" && !!o.reply_by && new Date(o.reply_by).getTime() <= Date.now();
}
