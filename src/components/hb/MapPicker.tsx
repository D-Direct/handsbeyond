"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { site } from "@/config/site";
import { createGoogleMap, googleSearch } from "@/lib/maps/google";
import { createLeafletMap, osmSearch } from "@/lib/maps/leaflet";
import type { LatLng, MapEngine, SearchHit } from "@/lib/maps/types";

export type { LatLng };

/**
 * Map for placing the agent's pin, with a search box ("Find on map").
 * Search a road, town or landmark, pick a result and the pin drops there;
 * tap the map or drag the pin to fine-tune.
 *
 * Uses Google Maps when a Maps key is set (site.googleMapsKey); otherwise
 * OpenStreetMap, where search runs when you press Enter or Find.
 */
export function MapPicker({
  value,
  onChange,
  onFound,
  others = [],
  height = 300,
}: {
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  /** Called with the address of a search result the visitor picked. */
  onFound?: (address: string) => void;
  others?: LatLng[];
  height?: number;
}) {
  const google = !!site.googleMapsKey;
  const box = useRef<HTMLDivElement>(null);
  const engine = useRef<MapEngine | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const create = google ? createGoogleMap : createLeafletMap;
    create(box.current!, value, others, (p) => onChangeRef.current(p))
      .then((e) => {
        if (cancelled) e.destroy();
        else engine.current = e;
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      engine.current?.destroy();
      engine.current = null;
    };
    // Set up once per mount; the pin itself is moved by clicks and search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (hit: { lat: number; lng: number; address: string }) => {
    const p = { lat: hit.lat, lng: hit.lng };
    engine.current?.setPin(p, true);
    onChangeRef.current(p);
    onFound?.(hit.address);
  };

  return (
    <div className="map-wrap">
      <PlaceSearch live={google} onPick={pick} />
      {failed ? (
        <p className="fp-err" role="alert">
          Sorry, the map didn&apos;t load. Please refresh the page and try again.
        </p>
      ) : (
        <div ref={box} className="map-picker" style={{ height }} role="application" aria-label="Map: tap to drop a pin" />
      )}
    </div>
  );
}

/** "Find on map" search box. `live`: suggestions while typing (Google). */
function PlaceSearch({ live, onPick }: { live: boolean; onPick: (hit: { lat: number; lng: number; address: string }) => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [active, setActive] = useState(-1);
  const seq = useRef(0);
  const search = live ? googleSearch : osmSearch;

  const run = async (text: string) => {
    const n = ++seq.current;
    if (text.trim().length < 3) {
      setHits(null);
      setNote("");
      return;
    }
    setBusy(true);
    try {
      const res = await search(text.trim());
      if (n !== seq.current) return;
      setHits(res);
      setActive(-1);
      setNote(res.length ? "" : "No matches. Try a road, town or nearby landmark, then drag the pin to the exact spot.");
    } catch {
      if (n === seq.current) setNote("Search isn't working right now. Tap the map to place the pin instead.");
    } finally {
      if (n === seq.current) setBusy(false);
    }
  };

  // Google: suggest while typing (short pause first).
  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => run(q), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, live]);

  const choose = async (hit: SearchHit) => {
    setHits(null);
    setNote("");
    setQ(hit.title);
    try {
      const found = await hit.resolve();
      if (found) onPick(found);
      else setNote("Couldn't find that spot on the map. Try another result.");
    } catch {
      setNote("Couldn't find that spot on the map. Try another result.");
    }
  };

  return (
    <div className="map-search">
      <div className="map-search-row">
        <input
          type="search"
          placeholder="Find on map: road, town or landmark"
          aria-label="Find on map"
          value={q}
          autoComplete="off"
          role="combobox"
          aria-expanded={!!hits?.length}
          aria-controls="map-search-list"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && hits?.length) {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, hits.length - 1));
            } else if (e.key === "ArrowUp" && hits?.length) {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              // Inside a bigger form: never submit it from here.
              e.preventDefault();
              if (hits?.length) choose(hits[Math.max(active, 0)]);
              else run(q);
            } else if (e.key === "Escape") setHits(null);
          }}
        />
        {!live && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => run(q)} disabled={busy}>
            {busy ? "Finding…" : "Find"}
          </button>
        )}
      </div>
      {!!hits?.length && (
        <ul className="map-search-list" id="map-search-list" role="listbox">
          {hits.map((h, i) => (
            <li key={h.id} role="option" aria-selected={i === active}>
              <button type="button" className={i === active ? "on" : ""} onClick={() => choose(h)}>
                <b>{h.title}</b>
                {h.sub && <span>{h.sub}</span>}
              </button>
            </li>
          ))}
          {live && <li className="map-search-credit">Powered by Google</li>}
        </ul>
      )}
      {note && <p className="fp-hint map-search-note">{note}</p>}
    </div>
  );
}
