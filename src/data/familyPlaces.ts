/**
 * People receiving help ("receiving parties") and places, for the
 * Family & Places page and the request form.
 *
 * Field names match the database tables `receiving_parties`, `places` and
 * `receiving_party_places`. The signed-in customer's own rows are loaded and
 * saved by src/lib/useFamilyPlaces.ts.
 */
import { coverageAreas } from "./coverage";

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

export const languageLabel: Record<Language, string> = { en: "English", si: "Sinhala", ta: "Tamil" };

export const placeTypeLabel: Record<PlaceType, string> = {
  home: "Home",
  rental: "Rental property",
  land: "Land / construction",
  hospital: "Hospital",
  other: "Other",
};

export const relationships = ["Father", "Mother", "Grandparent", "Aunt", "Uncle", "Sibling", "Tenant", "Caretaker", "Other"];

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
export function nearestAgentArea(p: { lat: number; lng: number }) {
  let best = agentAreaCentres[0];
  let bestKm = Infinity;
  for (const c of agentAreaCentres) {
    const d = distanceKm(p, c);
    if (d < bestKm) {
      best = c;
      bestKm = d;
    }
  }
  return bestKm < 15 ? `In the ${best.name} agent area` : `~${Math.round(bestKm)} km from ${best.name} agents`;
}
