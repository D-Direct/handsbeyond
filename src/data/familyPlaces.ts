/**
 * People receiving help ("receiving parties") and places, for the
 * Family & Places page and the request form.
 *
 * Field names match the database tables `receiving_parties`, `places` and
 * `receiving_party_places`. The signed-in customer's own rows are loaded and
 * saved by src/lib/useFamilyPlaces.ts.
 */
import { coverageAreas } from "./coverage";
import type { TextKey, Translator } from "@/i18n/format";

export type Language = "en" | "si" | "ta";
export type ConsentStatus = "not_asked" | "pending" | "given" | "refused";
export type PlaceType = "home" | "rental" | "land" | "hospital" | "other";

export type ReceivingParty = {
  id: string;
  full_name: string;
  relationship: string;
  phone: string;
  preferred_language: Language;
  consent_status: ConsentStatus;
  /** Linked places (from receiving_party_places). */
  place_ids: string[];
};

export type Place = {
  id: string;
  label: string;
  place_type: PlaceType;
  address_line: string;
  lat: number;
  lng: number;
  landmarks?: string;
};

/** Words for these labels are in src/i18n/text.json: show them with t(...). */
export const languageLabel: Record<Language, TextKey> = { en: "components_hb_jobview.022", si: "components_hb_jobview.023", ta: "components_hb_jobview.024" };

export const placeTypeLabel: Record<PlaceType, TextKey> = {
  home: "extra_familyplaces.home",
  rental: "data_familyplaces.001",
  land: "data_familyplaces.002",
  hospital: "data_familyplaces.003",
  other: "data_familyplaces.004",
};

/** Saved in the database in English; shown in the page's language with relationshipLabel(). */
export const relationships = ["Father", "Mother", "Grandparent", "Aunt", "Uncle", "Sibling", "Tenant", "Caretaker", "Other"];
const relationshipKey: Record<string, TextKey> = {
  Father: "data_familyplaces.005",
  Mother: "data_familyplaces.006",
  Grandparent: "data_familyplaces.007",
  Aunt: "data_familyplaces.008",
  Uncle: "data_familyplaces.009",
  Sibling: "data_familyplaces.010",
  Tenant: "data_familyplaces.011",
  Caretaker: "data_familyplaces.012",
  Other: "data_familyplaces.004",
};

/** "Mother" in the page's language (other words, typed by the customer, as they are). */
export function relationshipLabel(rel: string, t: Translator) {
  return relationshipKey[rel] ? t(relationshipKey[rel]) : rel;
}

/** Areas with agents, used to show roughly how far a pin is (from coverage.ts). */
export const agentAreaCentres = coverageAreas;

/** Straight-line distance in km. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** "In the Colombo agent area" or "~35 km from Kandy agents". */
export function nearestAgentArea(p: { lat: number; lng: number }, t: Translator) {
  let best = agentAreaCentres[0];
  let bestKm = Infinity;
  for (const c of agentAreaCentres) {
    const d = distanceKm(p, c);
    if (d < bestKm) {
      best = c;
      bestKm = d;
    }
  }
  return bestKm < 15
    ? t("data_familyplaces.013", { name: best.name })
    : t("data_familyplaces.014", { km: Math.round(bestKm), name: best.name });
}
