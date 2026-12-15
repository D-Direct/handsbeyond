export type LatLng = { lat: number; lng: number };

/** A map with one draggable pin, whatever draws it (Google or OpenStreetMap). */
export type MapEngine = {
  /** Move the pin (creating it if needed); `focus` zooms in on it. */
  setPin: (p: LatLng, focus?: boolean) => void;
  destroy: () => void;
};

/** One "Find on map" result. `resolve` looks up where it is. */
export type SearchHit = {
  id: string;
  title: string;
  sub?: string;
  resolve: () => Promise<(LatLng & { address: string }) | null>;
};

/** Sri Lanka, for the first view of an empty map. */
export const SRI_LANKA = { center: { lat: 7.6, lng: 80.7 }, zoom: 7 };
