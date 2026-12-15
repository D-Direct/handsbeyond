import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { site } from "@/config/site";
import type { LatLng, MapEngine, SearchHit } from "./types";
import { SRI_LANKA } from "./types";

/**
 * Google Maps (Maps JavaScript API + Places API (New)), used when
 * site.googleMapsKey is set. The key is a browser key: Google shows it to
 * every visitor, so it must be restricted to handsbeyond.com in Google Cloud.
 */
let configured = false;
function configure() {
  if (configured) return;
  setOptions({ key: site.googleMapsKey, v: "weekly", region: "LK", language: "en" });
  configured = true;
}

const toLatLng = (p: google.maps.LatLng | google.maps.LatLngLiteral | google.maps.LatLngAltitude | null | undefined): LatLng | null => {
  if (!p) return null;
  return typeof p.lat === "function" ? { lat: (p as google.maps.LatLng).lat(), lng: (p as google.maps.LatLng).lng() } : (p as LatLng);
};

function dot() {
  const d = document.createElement("span");
  d.className = "gm-dot";
  return d;
}

export async function createGoogleMap(box: HTMLElement, value: LatLng | null, others: LatLng[], onMove: (p: LatLng) => void): Promise<MapEngine> {
  configure();
  const [{ Map }, { AdvancedMarkerElement, PinElement }] = await Promise.all([importLibrary("maps"), importLibrary("marker")]);
  const map = new Map(box, {
    center: value ?? SRI_LANKA.center,
    zoom: value ? 17 : SRI_LANKA.zoom,
    mapId: site.googleMapId,
    // Satellite view helps find the right roof or gate.
    mapTypeControl: true,
    streetViewControl: false,
    fullscreenControl: false,
    clickableIcons: false,
    gestureHandling: "cooperative",
    draggableCursor: "crosshair",
  });
  for (const o of others) new AdvancedMarkerElement({ map, position: o, content: dot() });

  let marker: google.maps.marker.AdvancedMarkerElement | null = null;
  const setPin = (p: LatLng, focus = false) => {
    if (!marker) {
      const pin = new PinElement({ background: "#9E3B2B", borderColor: "#ffffff", glyphColor: "#ffffff" });
      marker = new AdvancedMarkerElement({ map, position: p, gmpDraggable: true, content: pin.element, title: "Drag to the exact spot" });
      marker.addListener("dragend", () => {
        const ll = toLatLng(marker!.position);
        if (ll) onMove(ll);
      });
    } else marker.position = p;
    if (focus) {
      map.setCenter(p);
      map.setZoom(18);
    }
  };
  if (value) setPin(value);
  const click = map.addListener("click", (e: google.maps.MapMouseEvent) => {
    const ll = toLatLng(e.latLng);
    if (!ll) return;
    setPin(ll);
    onMove(ll);
  });
  return {
    setPin,
    destroy: () => {
      click.remove();
      if (marker) marker.map = null;
    },
  };
}

/** One billing session per "type, pick a result" (Google charges per session). */
let session: google.maps.places.AutocompleteSessionToken | null = null;

/** Google address suggestions, Sri Lanka only. */
export async function googleSearch(q: string): Promise<SearchHit[]> {
  configure();
  const { AutocompleteSuggestion, AutocompleteSessionToken } = await importLibrary("places");
  session ??= new AutocompleteSessionToken();
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: q,
    includedRegionCodes: ["lk"],
    language: "en",
    region: "lk",
    sessionToken: session,
  });
  return suggestions
    .map((s) => s.placePrediction)
    .filter((p): p is google.maps.places.PlacePrediction => !!p)
    .map((p) => ({
      id: p.placeId,
      title: p.mainText?.text ?? p.text.text,
      sub: p.secondaryText?.text?.replace(/, Sri Lanka$/, ""),
      resolve: async () => {
        const place = p.toPlace();
        await place.fetchFields({ fields: ["location", "formattedAddress"] });
        session = null; // the session ends with this lookup
        const ll = toLatLng(place.location);
        return ll ? { ...ll, address: (place.formattedAddress ?? p.text.text).replace(/, Sri Lanka$/, "") } : null;
      },
    }));
}
