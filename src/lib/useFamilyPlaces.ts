"use client";

import { useCallback, useSyncExternalStore } from "react";
import { sampleParties, samplePlaces, type Place, type ReceivingParty } from "@/data/familyPlaces";

/**
 * PREVIEW store for people and places: starts from the sample data and keeps
 * additions in this browser tab (sessionStorage). Later this is replaced by
 * reading and writing the signed-in customer's rows in the database.
 */
const KEY = "hb-family-places-preview";
const EVENT = "hb:family-places";

type State = { parties: ReceivingParty[]; places: Place[] };

const initial: State = { parties: sampleParties, places: samplePlaces };
let cache: State | null = null;

function read(): State {
  if (cache) return cache;
  try {
    const raw = sessionStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as State) : initial;
  } catch {
    cache = initial;
  }
  return cache;
}

function write(next: State) {
  cache = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useFamilyPlaces() {
  const state = useSyncExternalStore(subscribe, read, () => initial);

  const addParty = useCallback((p: Omit<ReceivingParty, "id">) => {
    const party = { ...p, id: `p${Date.now()}` };
    const cur = read();
    write({ ...cur, parties: [...cur.parties, party] });
    return party;
  }, []);

  const addPlace = useCallback((p: Omit<Place, "id">) => {
    const place = { ...p, id: `l${Date.now()}` };
    const cur = read();
    write({ ...cur, places: [...cur.places, place] });
    return place;
  }, []);

  return { ...state, addParty, addPlace };
}
