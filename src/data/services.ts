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

export const priceTypeLabel: Record<PriceType, string> = {
  fixed: "Fixed price",
  hourly: "Hourly rate",
  errand: "Fee + items",
  contract: "Regular visits",
  plan: "Monthly plan",
  quote: "Get quotes",
};

export const priceTypeExplainer: Record<PriceType, string> = {
  fixed:
    "One price, shown upfront before you commit. The agent may suggest a different price once, with a reason; you approve it or we find another agent.",
  hourly:
    "You pay for the actual time, from the agent's check-in to check-out. We hold an estimate plus a small buffer, and refund anything unused.",
  errand:
    "You pay the agent's fee plus the cost of the items. You set a spending cap, the agent uploads receipts, and any unused money is refunded.",
  contract:
    "A set number of visits on a regular schedule, each with photo proof. Billed every two weeks; pause or cancel any time.",
  plan: "A monthly plan that bundles regular visits at a lower price than booking each one separately.",
  quote:
    "Describe the job and up to 3 vetted agents or partners send a price. They can't see each other's prices. You only pay once you pick one.",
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
