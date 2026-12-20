/**
 * The service catalogue: task groups and tasks.
 *
 * The groups, tasks, "what's included" points and sample prices now come from
 * the database (Supabase tables task_groups, tasks, task_highlights). They are
 * read when the site is built (scripts/fetch-catalog.mjs) and saved to
 * catalog.generated.json. To change a task or price: edit it in the admin app's
 * Tasks tab, then press "Publish to website" there.
 *
 * SAMPLE PRICES ARE EXAMPLES ONLY, in Sri Lankan rupees (LKR). Price types:
 *   fixed    – one price agreed upfront
 *   hourly   – rate per hour, pay for actual time
 *   errand   – agent fee plus the cost of items (spending cap, receipts)
 *   contract – price per visit on a regular schedule
 *   plan     – monthly subscription
 *   quote    – agents send prices; no set price
 */

import type { TextKey } from "@/i18n/format";
import catalog from "./catalog.generated.json";

export type PriceType = "fixed" | "hourly" | "errand" | "contract" | "plan" | "quote";

export type Task = {
  /** Database id (tasks.id), used when saving a request. */
  id: number;
  slug: string;
  name: string;
  /** One line used on tiles, lists and Google results. */
  summary: string;
  /** A short paragraph for the task page. */
  intro: string;
  /** What the agent does, as bullet points. */
  includes: string[];
  priceType: PriceType;
  /** Sample price (number only). Ignored for quote. */
  price?: number;
  /** Extra words after the price, e.g. "+ official fees". */
  priceNote?: string;
  /** The request must say who the help is for (a saved person). */
  needsPerson: boolean;
  /** The request must say where (a saved place). */
  needsPlace: boolean;
  /** How long it usually takes, e.g. "~60–90 mins". */
  duration?: string;
  /** Shown in the home page "What do you need help with?" section. */
  onHome?: boolean;
  /** Not running yet: shown as "Coming soon", requests are still taken. */
  comingSoon?: boolean;
};

export type Group = {
  slug: string;
  name: string;
  /** Short line for the home page tile. */
  tileText?: string;
  /** Text for the group page and Google. */
  description: string;
  tasks: Task[];
};

/** Words for these are in src/i18n/text.json: show them with t(...). */
export const priceTypeLabel: Record<PriceType, TextKey> = {
  fixed: "data_services.001",
  hourly: "data_services.002",
  errand: "data_services.003",
  contract: "data_services.004",
  plan: "data_services.005",
  quote: "data_price.001",
};

export const priceTypeExplainer: Record<PriceType, TextKey> = {
  fixed: "data_services.006",
  hourly: "data_services.007",
  errand: "data_services.008",
  contract: "data_services.009",
  plan: "data_services.010",
  quote: "data_services.011",
};

const loaded = catalog.groups as Group[];

/** The main task groups (tiles), in the order set in the database. */
export const groups: Group[] = loaded.filter((g) => g.slug !== "urgent-help");

/** Urgent help sits behind the full-width banner, not a tile. */
export const urgentGroup: Group = loaded.find((g) => g.slug === "urgent-help") ?? {
  slug: "urgent-help",
  name: "Urgent help now",
  description: "",
  tasks: [],
};

export const allGroups: Group[] = [...groups, urgentGroup];

export function findGroup(slug: string) {
  return allGroups.find((g) => g.slug === slug);
}

export function findTask(groupSlug: string, taskSlug: string) {
  return findGroup(groupSlug)?.tasks.find((t) => t.slug === taskSlug);
}

export function allTasks() {
  return allGroups.flatMap((g) => g.tasks.map((t) => ({ group: g, task: t })));
}
