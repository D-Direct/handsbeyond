/**
 * "Where we work": areas shown on the home page.
 *
 * Built from the database when the site is built (see scripts/fetch-catalog.mjs):
 * a district is listed once any of its towns has coverage_status "live" or
 * "coming_soon" in the Supabase `towns` table.
 *
 *  - live:  agents available now (filled dot)
 *  - soon:  launching first / being set up (outlined dot)
 */
import catalog from "./catalog.generated.json";

export type CoverageStatus = "live" | "soon";

export type CoverageArea = {
  name: string;
  status: CoverageStatus;
  /** Centre of the area, used to show roughly how far a pinned place is. */
  lat: number;
  lng: number;
};

export const coverageAreas = catalog.coverage as CoverageArea[];
