"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { Place, ReceivingParty } from "@/data/familyPlaces";
import { db } from "./supabase";
import { useAuth } from "./useAuth";

/**
 * People receiving help and places.
 *  - Signed in: the customer's own rows in the database tables
 *    receiving_parties, places and receiving_party_places.
 *  - Not signed in (request form only): what the visitor adds is kept in this
 *    browser tab as a draft, and saved to the database when they create
 *    their account and send the request (see saveDrafts).
 */
type State = { loadedFor: string | null; parties: ReceivingParty[]; places: Place[]; error: string };
export type NewParty = Omit<ReceivingParty, "id">;
export type NewPlace = Omit<Place, "id">;

const DRAFT_KEY = "hb-family-places-draft";
const empty: State = { loadedFor: null, parties: [], places: [], error: "" };
let dbState: State = empty;
let drafts: State | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readDrafts(): State {
  if (drafts) return drafts;
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    drafts = raw ? { ...empty, ...(JSON.parse(raw) as Partial<State>) } : empty;
  } catch {
    drafts = empty;
  }
  return drafts;
}

function writeDrafts(next: State) {
  drafts = next;
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ parties: next.parties, places: next.places }));
  } catch {
    /* ignore */
  }
  emit();
}

const PARTY_COLS = "id, full_name, relationship, phone, preferred_language, consent_status, receiving_party_places(place_id)";
const PLACE_COLS = "id, label, place_type, address_line, lat, lng, landmarks";

type PartyRow = Omit<ReceivingParty, "place_ids"> & { receiving_party_places: { place_id: string }[] };
const toParty = ({ receiving_party_places, ...p }: PartyRow): ReceivingParty => ({
  ...p,
  relationship: p.relationship ?? "",
  place_ids: receiving_party_places.map((r) => r.place_id),
});
const toPlace = (p: Place & { landmarks: string | null }): Place => ({ ...p, lat: Number(p.lat), lng: Number(p.lng), landmarks: p.landmarks ?? undefined });

async function loadFromDb(customerId: string) {
  // Always filter by the customer: the team (admin) logins may read everyone's
  // rows in the database, but on the website they only see their own.
  const [pr, pl] = await Promise.all([
    db().from("receiving_parties").select(PARTY_COLS).eq("customer_id", customerId).is("archived_at", null).order("created_at"),
    db().from("places").select(PLACE_COLS).eq("customer_id", customerId).is("archived_at", null).order("created_at"),
  ]);
  const places = ((pl.data ?? []) as (Place & { landmarks: string | null })[]).map(toPlace);
  const live = new Set(places.map((x) => x.id));
  dbState = {
    loadedFor: customerId,
    // Links to removed places are ignored.
    parties: ((pr.data ?? []) as PartyRow[]).map(toParty).map((p) => ({ ...p, place_ids: p.place_ids.filter((x) => live.has(x)) })),
    places,
    // Shown in the page's language by FamilyPlacesBoard (text key lib_usefamilyplaces.001).
    error: pr.error || pl.error ? "load-failed" : "",
  };
  emit();
}

async function insertParty(customerId: string, p: NewParty): Promise<ReceivingParty> {
  const { data, error } = await db()
    .from("receiving_parties")
    .insert({ customer_id: customerId, full_name: p.full_name, relationship: p.relationship, phone: p.phone, preferred_language: p.preferred_language })
    .select("id")
    .single();
  if (error) throw error;
  if (p.place_ids.length) {
    const links = p.place_ids.map((place_id) => ({ receiving_party_id: data.id, place_id }));
    const res = await db().from("receiving_party_places").insert(links);
    if (res.error) throw res.error;
  }
  return { ...p, id: data.id as string, consent_status: "not_asked" };
}

async function insertPlace(customerId: string, p: NewPlace): Promise<Place> {
  const { data, error } = await db()
    .from("places")
    .insert({ customer_id: customerId, label: p.label, place_type: p.place_type, address_line: p.address_line, lat: p.lat, lng: p.lng, landmarks: p.landmarks ?? null })
    .select("id")
    .single();
  if (error) throw error;
  return { ...p, id: data.id as string };
}

async function updatePartyRow(p: ReceivingParty, prev: ReceivingParty | undefined): Promise<ReceivingParty> {
  // A new phone number has not agreed to visits yet: ask again.
  const consent_status = prev && prev.phone !== p.phone ? "not_asked" : p.consent_status;
  const { error } = await db()
    .from("receiving_parties")
    .update({
      full_name: p.full_name,
      relationship: p.relationship,
      phone: p.phone,
      preferred_language: p.preferred_language,
      ...(consent_status !== p.consent_status ? { consent_status, consent_at: null } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", p.id);
  if (error) throw error;
  const before = prev?.place_ids ?? [];
  const gone = before.filter((x) => !p.place_ids.includes(x));
  const added = p.place_ids.filter((x) => !before.includes(x));
  if (gone.length) {
    const res = await db().from("receiving_party_places").delete().eq("receiving_party_id", p.id).in("place_id", gone);
    if (res.error) throw res.error;
  }
  if (added.length) {
    const res = await db().from("receiving_party_places").insert(added.map((place_id) => ({ receiving_party_id: p.id, place_id })));
    if (res.error) throw res.error;
  }
  return { ...p, consent_status };
}

async function updatePlaceRow(p: Place) {
  const { error } = await db()
    .from("places")
    .update({ label: p.label, place_type: p.place_type, address_line: p.address_line, lat: p.lat, lng: p.lng, landmarks: p.landmarks ?? null, updated_at: new Date().toISOString() })
    .eq("id", p.id);
  if (error) throw error;
}

/** Removing hides the row (archived_at), so past requests keep their person and address. */
async function archiveRow(table: "receiving_parties" | "places", id: string) {
  const { error } = await db().from(table).update({ archived_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

/**
 * After a visitor creates their account from the request form: save the
 * draft people and places they used, and return their new database ids
 * (draft id -> database id).
 */
export async function saveDrafts(customerId: string, partyIds: string[], placeIds: string[]) {
  const d = readDrafts();
  const ids = new Map<string, string>();
  for (const id of placeIds) {
    const pl = d.places.find((x) => x.id === id);
    if (pl) ids.set(id, (await insertPlace(customerId, pl)).id);
  }
  for (const id of partyIds) {
    const p = d.parties.find((x) => x.id === id);
    if (p) {
      const place_ids = p.place_ids.map((x) => ids.get(x)).filter((x): x is string => !!x);
      ids.set(id, (await insertParty(customerId, { ...p, place_ids })).id);
    }
  }
  writeDrafts(empty);
  await loadFromDb(customerId);
  return ids;
}

export function useFamilyPlaces() {
  const { ready, customer } = useAuth();
  const customerId = customer?.id ?? null;
  const state = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => (customerId ? dbState : readDrafts()),
    () => empty,
  );

  useEffect(() => {
    if (customerId && dbState.loadedFor !== customerId) loadFromDb(customerId);
  }, [customerId]);

  const addParty = useCallback(
    async (p: NewParty) => {
      if (!customerId) {
        const party = { ...p, id: `draft-p${Date.now()}` };
        const cur = readDrafts();
        writeDrafts({ ...cur, parties: [...cur.parties, party] });
        return party;
      }
      const party = await insertParty(customerId, p);
      dbState = { ...dbState, parties: [...dbState.parties, party] };
      emit();
      return party;
    },
    [customerId],
  );

  const addPlace = useCallback(
    async (p: NewPlace) => {
      if (!customerId) {
        const place = { ...p, id: `draft-l${Date.now()}` };
        const cur = readDrafts();
        writeDrafts({ ...cur, places: [...cur.places, place] });
        return place;
      }
      const place = await insertPlace(customerId, p);
      dbState = { ...dbState, places: [...dbState.places, place] };
      emit();
      return place;
    },
    [customerId],
  );

  const updateParty = useCallback(
    async (p: ReceivingParty) => {
      if (!customerId) {
        const cur = readDrafts();
        writeDrafts({ ...cur, parties: cur.parties.map((x) => (x.id === p.id ? p : x)) });
        return p;
      }
      const saved = await updatePartyRow(p, dbState.parties.find((x) => x.id === p.id));
      dbState = { ...dbState, parties: dbState.parties.map((x) => (x.id === p.id ? saved : x)) };
      emit();
      return saved;
    },
    [customerId],
  );

  const updatePlace = useCallback(
    async (p: Place) => {
      if (!customerId) {
        const cur = readDrafts();
        writeDrafts({ ...cur, places: cur.places.map((x) => (x.id === p.id ? p : x)) });
        return p;
      }
      await updatePlaceRow(p);
      dbState = { ...dbState, places: dbState.places.map((x) => (x.id === p.id ? p : x)) };
      emit();
      return p;
    },
    [customerId],
  );

  const removeParty = useCallback(
    async (id: string) => {
      if (!customerId) {
        const cur = readDrafts();
        return writeDrafts({ ...cur, parties: cur.parties.filter((x) => x.id !== id) });
      }
      await archiveRow("receiving_parties", id);
      dbState = { ...dbState, parties: dbState.parties.filter((x) => x.id !== id) };
      emit();
    },
    [customerId],
  );

  const removePlace = useCallback(
    async (id: string) => {
      const drop = (s: State): State => ({
        ...s,
        places: s.places.filter((x) => x.id !== id),
        parties: s.parties.map((p) => ({ ...p, place_ids: p.place_ids.filter((x) => x !== id) })),
      });
      if (!customerId) return writeDrafts(drop(readDrafts()));
      await archiveRow("places", id);
      dbState = drop(dbState);
      emit();
    },
    [customerId],
  );

  return {
    /** false until we know who is signed in and their lists have loaded. */
    loaded: ready && (!customerId || state.loadedFor === customerId),
    signedIn: !!customerId,
    parties: state.parties,
    places: state.places,
    error: state.error,
    addParty,
    addPlace,
    updateParty,
    updatePlace,
    removeParty,
    removePlace,
  };
}
