import { supabase } from "./supabase";

/** Live = shown and bookable, Coming soon = shown on the website, Hidden = not shown anywhere. */
export type PublishStatus = "live" | "coming_soon" | "hidden";

export const STATUS_WORDS: Record<PublishStatus, { label: string; tone: "green" | "sand" | "grey" }> = {
  live: { label: "Live", tone: "green" },
  coming_soon: { label: "Coming soon", tone: "sand" },
  hidden: { label: "Hidden", tone: "grey" },
};

export type TaskGroup = {
  id: number;
  slug: string;
  name_en: string;
  tile_text: string | null;
  description: string | null;
  status: PublishStatus;
  sort_order: number;
  updated_at: string;
};

export type TaskRow = {
  id: number;
  group_id: number;
  slug: string;
  name_en: string;
  summary: string | null;
  description: string | null;
  duration_text: string | null;
  default_pricing_method_id: number | null;
  sample_price: number | null;
  price_unit: string | null;
  price_note: string | null;
  status: PublishStatus;
  show_on_home: boolean;
  needs_receiving_party: boolean;
  needs_place: boolean;
  commission_pct: number | null;
  needs_approval: boolean;
  assignment: "coordinator" | "open_pool";
  offer_reply_minutes: number | null;
  nobody_home_wait_minutes: number | null;
  counter_offer_max_ratio: number | null;
  cancel_cutoff_hours: number | null;
  team_notes: string | null;
  sort_order: number;
  updated_at: string;
};

export type PricingMethod = { id: number; code: string; name: string };

/** "Phone & tech help" -> "phone-and-tech-help" (the page address on the website). */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Settings key that remembers when the website was last published. */
export const PUBLISHED_KEY = "website_published_at";

export async function loadPublishedAt(): Promise<string | null> {
  const { data, error } = await supabase.from("settings").select("value").eq("key", PUBLISHED_KEY).maybeSingle();
  if (error) throw error;
  return data?.value || null;
}

/**
 * Asks the website to rebuild from the database (via the "publish-website"
 * database function, which keeps the Cloudflare link secret). The new site is
 * live about 2–3 minutes later.
 */
export async function publishWebsite(): Promise<{ alreadyQueued: boolean }> {
  const { data, error } = await supabase.functions.invoke("publish-website", { method: "POST" });
  if (error) {
    // Show the function's own message when there is one.
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      const body = await ctx.json().catch(() => null);
      if (body?.error) throw new Error(body.error);
    }
    throw error;
  }
  return { alreadyQueued: !!data?.alreadyQueued };
}

/** Empty text box -> null; otherwise a number (NaN when it isn't one). */
export function numOrNull(v: string): number | null {
  const s = v.trim().replace(/,/g, "");
  return s === "" ? null : Number(s);
}
