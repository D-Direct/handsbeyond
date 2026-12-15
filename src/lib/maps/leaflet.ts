import type { LatLng, MapEngine, SearchHit } from "./types";
import { SRI_LANKA } from "./types";

/** OpenStreetMap map (Leaflet). Used when no Google Maps key is set. */
export async function createLeafletMap(box: HTMLElement, value: LatLng | null, others: LatLng[], onMove: (p: LatLng) => void): Promise<MapEngine> {
  const L = (await import("leaflet")).default;
  const start = value ?? SRI_LANKA.center;
  const m = L.map(box, { scrollWheelZoom: false }).setView([start.lat, start.lng], value ? 16 : SRI_LANKA.zoom);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(m);
  for (const o of others) {
    L.circleMarker([o.lat, o.lng], { radius: 5, color: "#D6A66B", fillColor: "#D6A66B", fillOpacity: 1 }).addTo(m);
  }
  const icon = L.divIcon({ className: "hb-pin", html: "<span></span>", iconSize: [28, 38], iconAnchor: [14, 38] });
  let marker: import("leaflet").Marker | null = null;
  const setPin = (p: LatLng, focus = false) => {
    if (!marker) {
      marker = L.marker([p.lat, p.lng], { icon, draggable: true }).addTo(m);
      marker.on("dragend", () => {
        const ll = marker!.getLatLng();
        onMove({ lat: ll.lat, lng: ll.lng });
      });
    } else marker.setLatLng([p.lat, p.lng]);
    if (focus) m.setView([p.lat, p.lng], 17);
  };
  if (value) setPin(value);
  m.on("click", (e) => {
    const p = { lat: e.latlng.lat, lng: e.latlng.lng };
    setPin(p);
    onMove(p);
  });
  // The map may sit in a dialog that just opened: re-measure.
  setTimeout(() => m.invalidateSize(), 50);
  return { setPin, destroy: () => m.remove() };
}

type NominatimHit = { place_id: number; lat: string; lon: string; display_name: string; name?: string };

/**
 * OpenStreetMap search (Nominatim), Sri Lanka only. Their rules allow a
 * search when the visitor presses Find, not suggestions while typing.
 */
export async function osmSearch(q: string): Promise<SearchHit[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=lk&limit=5&accept-language=en&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`search ${res.status}`);
  const rows = (await res.json()) as NominatimHit[];
  return rows.map((r) => {
    const [first, ...rest] = r.display_name.split(", ");
    return {
      id: String(r.place_id),
      title: r.name || first,
      sub: (r.name ? r.display_name.replace(`${r.name}, `, "") : rest.join(", ")).replace(/, Sri Lanka$/, ""),
      resolve: async () => ({ lat: Number(r.lat), lng: Number(r.lon), address: r.display_name.replace(/, Sri Lanka$/, "") }),
    };
  });
}
