"use client";

import Link from "next/link";
import { useState } from "react";
import { useFamilyPlaces } from "@/lib/useFamilyPlaces";
import { languageLabel, nearestAgentArea, relationshipLabel, type ReceivingParty } from "@/data/familyPlaces";
import { useT } from "@/i18n/client";
import type { TextKey } from "@/i18n/format";
import { PersonFields } from "./PersonFields";
import { PlaceFields } from "./PlaceFields";

const initials = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const consentTag: Record<ReceivingParty["consent_status"], [TextKey, string]> = {
  given: ["components_hb_familyplacesboard.001", ""],
  pending: ["components_hb_familyplacesboard.002", " warn"],
  not_asked: ["components_hb_familyplacesboard.003", " warn"],
  refused: ["components_hb_familyplacesboard.004", " warn"],
};

/** Family & Places: the signed-in customer's saved people receiving help and places. */
export function FamilyPlacesBoard() {
  const t = useT();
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

  if (!loaded) return <p className="muted">{t("components_hb_accountview.019")}</p>;
  if (!signedIn)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>{t("components_hb_familyplacesboard.005")}</p>
        {t.rich("components_hb_accountview.046", {
          Link: (c) => (
            <Link className="btn btn-primary" href={t.href(`/sign-in/?next=${t.href("/family-and-places/")}`)}>
              {c}
            </Link>
          ),
        })}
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
  const title = t(
    dialog === "place"
      ? editId ? "extra_fp.title_edit_place" : "extra_fp.title_add_place"
      : editId ? "extra_fp.title_edit_person" : "extra_fp.title_add_person",
  );

  const pickPerson = (p: ReceivingParty) => {
    setSelP(p.id);
    if (p.place_ids.length && !p.place_ids.includes(selL ?? "")) setSelL(p.place_ids[0]);
  };

  return (
    <>
      {error && <p className="fp-err" role="alert">{t("lib_usefamilyplaces.001")}</p>}
      <div className="fp-grid">
        <section className="fp-card" aria-labelledby="fp-people">
          <div className="fp-card-head">
            <h2 id="fp-people">
              {t.rich("components_hb_familyplacesboard.006", { small: (c) => <small>{c}</small> }, { length: parties.length })}
            </h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => open("person")}>
              {t("components_hb_familyplacesboard.007")}
            </button>
          </div>
          {parties.length === 0 && <p className="muted">{t("components_hb_familyplacesboard.008")}</p>}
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
                    {relationshipLabel(p.relationship, t)} · {t(languageLabel[p.preferred_language])} · {p.phone}
                  </span>
                  <span className={`fp-tag${cls}`}>{t(tag)}</span>
                  {usual && <span className="fp-sub"> · {usual}</span>}
                </span>
              </button>
              <button type="button" className="btn btn-outline btn-sm fp-edit" aria-label={t("components_hb_familyplacesboard.009", { full_name: p.full_name })} onClick={() => open("person", p.id)}>
                {t("components_hb_accountview.052")}
              </button>
              </div>
            );
          })}
        </section>

        <section className="fp-card" aria-labelledby="fp-places">
          <div className="fp-card-head">
            <h2 id="fp-places">
              {t.rich("components_hb_familyplacesboard.010", { small: (c) => <small>{c}</small> }, { length: places.length })}
            </h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => open("place")}>
              {t("components_hb_familyplacesboard.011")}
            </button>
          </div>
          {places.length === 0 && <p className="muted">{t("components_hb_familyplacesboard.012")}</p>}
          {places.map((l) => (
            <div key={l.id} className="fp-item">
            <button type="button" className={`fp-row${l.id === place?.id ? " sel" : ""}`} aria-pressed={l.id === place?.id} onClick={() => setSelL(l.id)}>
              {t.rich(
                "components_hb_familyplacesboard.013",
                {
                  span: (c, i) =>
                    i === 0 ? (
                      <span className="fp-pin" aria-hidden="true">
                        {c}
                      </span>
                    ) : i === 1 ? (
                      <span>{c}</span>
                    ) : i === 2 ? (
                      <span className="fp-sub">{c}</span>
                    ) : i === 3 ? (
                      <span className="fp-tag">{c}</span>
                    ) : (
                      <span className="fp-sub"> {c}</span>
                    ),
                  b: (c) => <b>{c}</b>,
                },
                { label: l.label, address_line: l.address_line, area: nearestAgentArea(l, t) },
              )}
            </button>
            <button type="button" className="btn btn-outline btn-sm fp-edit" aria-label={t("components_hb_familyplacesboard.014", { label: l.label })} onClick={() => open("place", l.id)}>
              {t("components_hb_accountview.052")}
            </button>
            </div>
          ))}
        </section>
      </div>

      <div className="fp-bar">
        <p>
          {person && place ? (
            <>
              {t.rich("extra_fp.request_for", {}, { name: person.full_name.split(" ")[0], place: place.label })}
            </>
          ) : (
            t("components_hb_familyplacesboard.015")
          )}
        </p>
        {person && place && (
          <Link className="btn btn-light" href={t.href(`/?for=${person.id}&at=${place.id}#request`)}>
            {t("components_hb_familyplacesboard.016")}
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
              <button className="close-modal" type="button" aria-label={t("components_howitworkssteps.007")} onClick={close}>
                ✕
              </button>
            </div>
            {editingParty ? (
              <PersonFields
                key={editingParty.id}
                places={places}
                initial={editingParty}
                saveLabel={t("components_hb_accountview.053")}
                onCancel={close}
                onSave={async (p) => {
                  setSaveErr("");
                  try {
                    const saved = await updateParty({ ...p, id: editingParty.id });
                    close();
                    setMsg(
                      saved.consent_status === "not_asked" && editingParty.consent_status !== "not_asked"
                        ? t("extra_fp.updated_number", { name: saved.full_name })
                        : t("extra_fp.updated", { name: saved.full_name }),
                    );
                  } catch {
                    setSaveErr(t("extra_fp.save_failed"));
                  }
                }}
                onRemove={async () => {
                  setSaveErr("");
                  try {
                    await removeParty(editingParty.id);
                    if (selP === editingParty.id) setSelP(null);
                    close();
                    setMsg(t("extra_fp.removed", { name: editingParty.full_name }));
                  } catch {
                    setSaveErr(t("extra_fp.remove_them_failed"));
                  }
                }}
              />
            ) : editingPlace ? (
              <PlaceFields
                key={editingPlace.id}
                others={places.filter((l) => l.id !== editingPlace.id)}
                initial={editingPlace}
                saveLabel={t("components_hb_accountview.053")}
                onCancel={close}
                onSave={async (p) => {
                  setSaveErr("");
                  try {
                    await updatePlace({ ...p, id: editingPlace.id });
                    close();
                    setMsg(t("extra_fp.updated", { name: p.label }));
                  } catch {
                    setSaveErr(t("extra_fp.save_failed"));
                  }
                }}
                onRemove={async () => {
                  setSaveErr("");
                  try {
                    await removePlace(editingPlace.id);
                    if (selL === editingPlace.id) setSelL(null);
                    close();
                    setMsg(t("extra_fp.removed", { name: editingPlace.label }));
                  } catch {
                    setSaveErr(t("extra_fp.remove_it_failed"));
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
                    setMsg(t("extra_fp.person_saved", { name: np.full_name }));
                  } catch {
                    setSaveErr(t("extra_fp.save_failed"));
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
                    setMsg(t("extra_fp.place_saved", { name: nl.label }));
                  } catch {
                    setSaveErr(t("extra_fp.save_failed"));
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
