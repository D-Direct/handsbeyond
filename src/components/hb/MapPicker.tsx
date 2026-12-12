"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";

export type LatLng = { lat: number; lng: number };

/**
 * Map for dropping a pin (OpenStreetMap). Tap or click to place the pin,
 * drag it to adjust. Starts on Sri Lanka, or on `value` if set.
 */
export function MapPicker({
  value,
  onChange,
  others = [],
  height = 300,
}: {
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  others?: LatLng[];
  height?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current || map.current) return;
      const m = L.map(box.current, { scrollWheelZoom: false }).setView(value ? [value.lat, value.lng] : [7.6, 80.7], value ? 14 : 7);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      for (const o of others) {
        L.circleMarker([o.lat, o.lng], { radius: 5, color: "#D6A66B", fillColor: "#D6A66B", fillOpacity: 1 }).addTo(m);
      }
      const icon = L.divIcon({ className: "hb-pin", html: "<span></span>", iconSize: [28, 38], iconAnchor: [14, 38] });
      const place = (p: LatLng) => {
        if (!marker.current) {
          marker.current = L.marker([p.lat, p.lng], { icon, draggable: true }).addTo(m);
          marker.current.on("dragend", () => {
            const ll = marker.current!.getLatLng();
            onChangeRef.current({ lat: ll.lat, lng: ll.lng });
          });
        } else marker.current.setLatLng([p.lat, p.lng]);
      };
      if (value) place(value);
      m.on("click", (e) => {
        const p = { lat: e.latlng.lat, lng: e.latlng.lng };
        place(p);
        onChangeRef.current(p);
      });
      map.current = m;
      // The map may sit in a dialog that just opened: re-measure.
      setTimeout(() => m.invalidateSize(), 50);
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
    // Set up once per mount; the pin itself is controlled by clicks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={box} className="map-picker" style={{ height }} role="application" aria-label="Map: tap to drop a pin" />;
}
