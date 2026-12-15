"use client";

import Link from "next/link";
import { useState } from "react";
import { useFamilyPlaces } from "@/lib/useFamilyPlaces";
import { languageLabel, nearestAgentArea, type ReceivingParty } from "@/data/familyPlaces";
import { PersonFields } from "./PersonFields";
import { PlaceFields } from "./PlaceFields";

const initials = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const consentTag: Record<ReceivingParty["consent_status"], [string, string]> = {
  given: ["Consent given", ""],
  pending: ["Welcome message sent", " warn"],
  not_asked: ["Welcome message not sent yet", " warn"],
  refused: ["Declined visits", " warn"],
};

/** Family & Places: the signed-in customer's saved people receiving help and places. */
export function FamilyPlacesBoard() {
  const { loaded, signedIn, parties, places, error, addParty, addPlace, updateParty, updatePlace, removeParty, removePlace } = useFamilyPlaces();
  const [selP, setSelP] = useState<string | null>(null);
  const [selL, setSelL] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"person" | "place" | null>(null);
  /** Set when the dialog edits an existing person or place. */
  const [editId, setEditId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");

  // Nothing picked yet: start with the first person and their usual place.
  const person = parties.find((p) => p.id === selP) ?? parties[0];
  const place = places.find((l) => l.id === selL) ?? places.find((l) => person?.place_ids.includes(l.id)) ?? places[0];

  if (!loaded) return <p className="muted">Loading…</p>;
  if (!signedIn)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>Sign in to see and save the people receiving help and the places our agents travel to.</p>
        <Link className="btn btn-primary" href="/sign-in/?next=/family-and-places/">
          Sign in or create an account
        </Link>
      </div>
    );

  const open = (kind: "person" | "place", id: string | null = null) => {
    setSaveErr("");
    setEditId(id);
    setDialog(kind);
  };
  const close = () => {
    setDialog(null);
    setEditId(null);
  };
  const editingParty = dialog === "person" && editId ? parties.find((p) => p.id === editId) : undefined;
  const editingPlace = dialog === "place" && editId ? places.find((l) => l.id === editId) : undefined;
  const title = `${editId ? "Edit" : "Add"} ${dialog === "place" ? "place" : "person"}`;

  const pickPerson = (p: ReceivingParty) => {
    setSelP(p.id);
    if (p.place_ids.length && !p.place_ids.includes(selL ?? "")) setSelL(p.place_ids[0]);
  };

  return (
    <>
      {error && <p className="fp-err" role="alert">{error}</p>}
      <div className="fp-grid">
        <section className="fp-card" aria-labelledby="fp-people">
          <div className="fp-card-head">
            <h2 id="fp-people">
              Receiving parties <small>({parties.length})</small>
            </h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => open("person")}>
              + Add person
            </button>
          </div>
          {parties.length === 0 && <p className="muted">No one saved yet. Add a parent, relative or tenant.</p>}
          {parties.map((p) => {
            const [tag, cls] = consentTag[p.consent_status];
            const usual = p.place_ids
              .map((id) => places.find((l) => l.id === id)?.label)
              .filter(Boolean)
              .join(", ");
            return (
              <div key={p.id} className="fp-item">
              <button type="button" className={`fp-row${p.id === person?.id ? " sel" : ""}`} aria-pressed={p.id === person?.id} onClick={() => pickPerson(p)}>
                <span className="fp-av">{initials(p.full_name)}</span>
                <span>
                  <b>{p.full_name}</b>
                  <span className="fp-sub">
                    {p.relationship} · {languageLabel[p.preferred_language]} · {p.phone}
                  </span>
                  <span className={`fp-tag${cls}`}>{tag}</span>
                  {usual && <span className="fp-sub"> · {usual}</span>}
                </span>
              </button>
              <button type="button" className="btn btn-outline btn-sm fp-edit" aria-label={`Edit ${p.full_name}`} onClick={() => open("person", p.id)}>
                Edit
              </button>
              </div>
            );
          })}
        </section>

        <section className="fp-card" aria-labelledby="fp-places">
          <div className="fp-card-head">
            <h2 id="fp-places">
              Places <small>({places.length})</small>
            </h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => open("place")}>
              + Add place
            </button>
          </div>
          {places.length === 0 && <p className="muted">No places saved yet. Add a home or property with a map pin.</p>}
          {places.map((l) => (
            <div key={l.id} className="fp-item">
            <button type="button" className={`fp-row${l.id === place?.id ? " sel" : ""}`} aria-pressed={l.id === place?.id} onClick={() => setSelL(l.id)}>
              <span className="fp-pin" aria-hidden="true">
                📍
              </span>
              <span>
                <b>{l.label}</b>
                <span className="fp-sub">{l.address_line}</span>
                <span className="fp-tag">Pinned</span>
                <span className="fp-sub"> · {nearestAgentArea(l)}</span>
              </span>
            </button>
            <button type="button" className="btn btn-outline btn-sm fp-edit" aria-label={`Edit ${l.label}`} onClick={() => open("place", l.id)}>
              Edit
            </button>
            </div>
          ))}
        </section>
      </div>

      <div className="fp-bar">
        <p>
          {person && place ? (
            <>
              Request help for <strong>{person.full_name.split(" ")[0]}</strong> at <strong>{place.label}</strong>
            </>
          ) : (
            "Pick a person and a place to start a request."
          )}
        </p>
        {person && place && (
          <Link className="btn btn-light" href={`/?for=${person.id}&at=${place.id}#request`}>
            Request help →
          </Link>
        )}
      </div>
      <p className="fp-msg" role="status">
        {msg}
      </p>

      <div className={`modal-backdrop${dialog ? " open" : ""}`} onClick={(e) => e.target === e.currentTarget && close()} role="dialog" aria-modal="true" aria-label={title}>
        {dialog && (
          <div className="modal-box fp-dialog">
            <div className="modal-head">
              <h3 style={{ margin: 0, fontFamily: "var(--serif)", fontWeight: 400, fontSize: "1.6rem" }}>{title}</h3>
              <button className="close-modal" type="button" aria-label="Close" onClick={close}>
                ✕
              </button>
            </div>
            {editingParty ? (
              <PersonFields
                key={editingParty.id}
                places={places}
                initial={editingParty}
                saveLabel="Save changes"
                onCancel={close}
                onSave={async (p) => {
                  setSaveErr("");
                  try {
                    const saved = await updateParty({ ...p, id: editingParty.id });
                    close();
                    setMsg(
                      saved.consent_status === "not_asked" && editingParty.consent_status !== "not_asked"
                        ? `${saved.full_name} updated. Their number changed, so our team will send a new welcome message before the next visit.`
                        : `${saved.full_name} updated.`,
                    );
                  } catch {
                    setSaveErr("Sorry, that didn't save. Please try again.");
                  }
                }}
                onRemove={async () => {
                  setSaveErr("");
                  try {
                    await removeParty(editingParty.id);
                    if (selP === editingParty.id) setSelP(null);
                    close();
                    setMsg(`${editingParty.full_name} removed.`);
                  } catch {
                    setSaveErr("Sorry, we couldn't remove them. Please try again.");
                  }
                }}
              />
            ) : editingPlace ? (
              <PlaceFields
                key={editingPlace.id}
                others={places.filter((l) => l.id !== editingPlace.id)}
                initial={editingPlace}
                saveLabel="Save changes"
                onCancel={close}
                onSave={async (p) => {
                  setSaveErr("");
                  try {
                    await updatePlace({ ...p, id: editingPlace.id });
                    close();
                    setMsg(`${p.label} updated.`);
                  } catch {
                    setSaveErr("Sorry, that didn't save. Please try again.");
                  }
                }}
                onRemove={async () => {
                  setSaveErr("");
                  try {
                    await removePlace(editingPlace.id);
                    if (selL === editingPlace.id) setSelL(null);
                    close();
                    setMsg(`${editingPlace.label} removed.`);
                  } catch {
                    setSaveErr("Sorry, we couldn't remove it. Please try again.");
                  }
                }}
              />
            ) : dialog === "person" ? (
              <PersonFields
                places={places}
                onCancel={close}
                onSave={async (p) => {
                  setSaveErr("");
                  try {
                    const np = await addParty(p);
                    setSelP(np.id);
                    close();
                    setMsg(`${np.full_name} saved. Before the first visit, our team will send them a welcome message asking for their consent.`);
                  } catch {
                    setSaveErr("Sorry, that didn't save. Please try again.");
                  }
                }}
              />
            ) : (
              <PlaceFields
                others={places}
                onCancel={close}
                onSave={async (p) => {
                  setSaveErr("");
                  try {
                    const nl = await addPlace(p);
                    setSelL(nl.id);
                    close();
                    setMsg(`${nl.label} saved with its map pin.`);
                  } catch {
                    setSaveErr("Sorry, that didn't save. Please try again.");
                  }
                }}
              />
            )}
            {saveErr && <p className="fp-err" role="alert">{saveErr}</p>}
          </div>
        )}
      </div>
    </>
  );
}
