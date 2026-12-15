/**
 * Home page "What do you need help with?" section: categories and tasks.
 *
 * Built from the task catalogue (database, via catalog.generated.json): every
 * group with at least one task ticked "Show on home page" in the admin Tasks
 * tab becomes a category button, and its ticked tasks become the cards (at most
 * HOME_TASKS_PER_GROUP, in their admin order, so the section fits one laptop
 * screen). Prices stay at $0 until the team confirms them.
 */

import { allGroups } from "./services";

/** More cards than this would push the section past one laptop screen. */
export const HOME_TASKS_PER_GROUP = 4;

/** Shown instead of real prices until the team confirms them. */
const HOME_PRICE = "Est. $0 USD";

export type HomeTask = {
  /** Card title and preview heading. */
  title: string;
  /** The matching task in the database (its slug), so "Request this task" picks it in the form. */
  taskSlug?: string;
  /** One-line summary under the card title. */
  sub: string;
  /** Shown as a tag in the preview, e.g. "⏱ ~60–90 mins". */
  duration: string;
  /** Sample price tag in the preview. */
  price: string;
  /** Preview paragraph. */
  desc: string;
  /** "What you get" ticks in the preview. */
  checks: string[];
  /** Task isn't running yet: show "Coming soon" and the "drop a message" note. */
  comingSoon?: boolean;
  /** Database task id, for requests sent straight from the card. */
  taskId?: number;
  /** The request needs a saved person / place (see Task.needsPerson). */
  needsPerson?: boolean;
  needsPlace?: boolean;
};

export type HomeCategory = {
  /** Short id used by the page. */
  key: string;
  /** Matching service group page, e.g. /services/look-after-family/. */
  groupSlug: string;
  label: string;
  tasks: HomeTask[];
};

export const homeCategories: HomeCategory[] = allGroups
  .map((g) => ({
    key: g.slug,
    groupSlug: g.slug,
    label: g.name,
    tasks: g.tasks
      .filter((t) => t.onHome)
      .slice(0, HOME_TASKS_PER_GROUP)
      .map((t) => ({
        title: t.name,
        taskSlug: t.slug,
        sub: t.summary,
        duration: t.duration ? `⏱ ${t.duration}` : "",
        price: HOME_PRICE,
        desc: t.intro,
        checks: t.includes,
        comingSoon: !!t.comingSoon,
        taskId: t.id,
        needsPerson: t.needsPerson,
        needsPlace: t.needsPlace,
      })),
  }))
  .filter((c) => c.tasks.length > 0);
