// Runs automatically before every `npm run build` (see "prebuild" in package.json).
// Reads task groups, tasks, highlights, prices and coverage areas from the
// Supabase database and saves them to src/data/catalog.generated.json, which
// the pages are built from. Only public, read-only data is read (anon key).
//
// If the database can't be reached, the last saved copy of the file is kept
// and the build carries on, so the site never breaks because of this step.
import { readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../src/data/catalog.generated.json", import.meta.url);
const URL_ = (process.env.NEXT_PUBLIC_SUPABASE_URL || "https://byhjxzjzpmqxiiemxxgg.supabase.co").replace(/\/$/, "");
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_5zWnCtKTHnYs4AVeMgOH9w_t8bUGWeE";

async function get(path) {
  const res = await fetch(`${URL_}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

/** Database pricing method + price unit -> the price type the pages use. */
function priceType(t, methodCode) {
  if (t.price_unit && /items/i.test(t.price_unit)) return "errand";
  switch (methodCode) {
    case "rate": return "hourly";
    case "quotes":
    case "quote_after_inspection":
    case "partner_rates": return "quote";
    case "contract": return "contract";
    case "plans": return "plan";
    default: return "fixed";
  }
}

async function load() {
  const [groups, tasks, highlights, methods, districts, towns] = await Promise.all([
    get("task_groups?select=id,slug,name_en,tile_text,description,status,sort_order&status=neq.hidden&order=sort_order,id"),
    get("tasks?select=id,group_id,slug,name_en,summary,description,default_pricing_method_id,sample_price,price_unit,price_note,duration_text,show_on_home,status,needs_receiving_party,needs_place,sort_order&status=neq.hidden&order=sort_order,id"),
    get("task_highlights?select=task_id,text_en,sort_order&order=sort_order,id"),
    get("pricing_methods?select=id,code&is_active=eq.true"),
    get("districts?select=id,name_en,lat,lng,sort_order&order=sort_order,id"),
    get("towns?select=id,district_id,name_en,lat,lng,coverage_status&order=id"),
  ]);
  return { groups, tasks, highlights, methods, districts, towns };
}

/** Turns the database rows into the shape the pages use. */
export function build({ groups, tasks, highlights, methods, districts, towns }) {
  if (!groups.length || !tasks.length) throw new Error("no task groups or tasks returned");
  const code = Object.fromEntries(methods.map((m) => [m.id, m.code]));

  const outGroups = groups.map((g) => ({
    slug: g.slug,
    name: g.name_en,
    ...(g.tile_text ? { tileText: g.tile_text } : {}),
    description: g.description ?? "",
    tasks: tasks
      .filter((t) => t.group_id === g.id)
      .map((t) => {
        const type = priceType(t, code[t.default_pricing_method_id]);
        const price = t.sample_price == null ? undefined : Number(t.sample_price);
        return {
          id: t.id,
          slug: t.slug,
          name: t.name_en,
          summary: t.summary ?? "",
          intro: t.description ?? "",
          includes: highlights.filter((h) => h.task_id === t.id).map((h) => h.text_en),
          priceType: type === "quote" || price === undefined ? "quote" : type,
          ...(type !== "quote" && price !== undefined ? { price } : {}),
          ...(t.price_note ? { priceNote: t.price_note } : {}),
          needsPerson: t.needs_receiving_party,
          needsPlace: t.needs_place,
          ...(t.duration_text ? { duration: t.duration_text } : {}),
          ...(t.show_on_home ? { onHome: true } : {}),
          ...(t.status === "coming_soon" ? { comingSoon: true } : {}),
        };
      }),
  }));

  // Coverage: a district is shown once any of its towns is live or coming soon.
  const coverage = districts
    .map((d) => {
      const ts = towns.filter((t) => t.district_id === d.id && t.coverage_status !== "not_covered");
      if (!ts.length) return null;
      return {
        name: d.name_en,
        status: ts.some((t) => t.coverage_status === "live") ? "live" : "soon",
        lat: Number(d.lat ?? ts[0].lat),
        lng: Number(d.lng ?? ts[0].lng),
      };
    })
    .filter(Boolean);

  return { source: "database", groups: outGroups, coverage };
}

async function main() {
  // `--raw file.json` builds from saved rows instead of the database (for testing).
  const i = process.argv.indexOf("--raw");
  const raw = i > 0 ? JSON.parse(readFileSync(process.argv[i + 1], "utf8")) : await load();
  const data = build(raw);
  writeFileSync(OUT, JSON.stringify(data, null, 2) + "\n");
  const n = data.groups.reduce((a, g) => a + g.tasks.length, 0);
  console.log(`Catalog: ${data.groups.length} groups, ${n} tasks, ${data.coverage.length} areas loaded from the database.`);
}

main().catch((e) => {
  try {
    readFileSync(OUT);
  } catch {
    console.error("Catalog: could not load from the database and there is no saved copy.", e);
    process.exit(1);
  }
  console.warn(`Catalog: could not load from the database (${e.message}). Using the last saved copy.`);
});
