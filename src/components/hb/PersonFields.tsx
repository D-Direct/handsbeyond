"use client";

import { useState } from "react";
import { RemoveButton } from "./RemoveButton";
import { relationships, languageLabel, type Language, type ReceivingParty, type Place } from "@/data/familyPlaces";

type NewParty = Omit<ReceivingParty, "id">;

/**
 * Fields for adding a person receiving help, or editing one (`initial`).
 * Not a <form>, so it can sit inside another form.
 */
export function PersonFields({
  places,
  initial,
  onSave,
  onCancel,
  onRemove,
  saveLabel = "Save person",
}: {
  places: Place[];
  initial?: NewParty;
  onSave: (p: NewParty) => void | Promise<void>;
  onCancel?: () => void;
  /** Shown when editing: hides the person from the lists. */
  onRemove?: () => void | Promise<void>;
  saveLabel?: string;
}) {
  const [name, setName] = useState(initial?.full_name ?? "");
  const [rel, setRel] = useState(initial?.relationship || relationships[0]);
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [lang, setLang] = useState<Language>(initial?.preferred_language ?? "si");
  const [linked, setLinked] = useState<string[]>(initial?.place_ids ?? []);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!name.trim() || !phone.trim()) return setErr(true);
    setBusy(true);
    try {
      await onSave({ full_name: name.trim(), relationship: rel, phone: phone.trim(), preferred_language: lang, consent_status: initial?.consent_status ?? "not_asked", place_ids: linked });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fp-fields">
      <div className="form-grid">
        <div className="field">
          <label htmlFor="np-name">Full name</label>
          <input id="np-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="np-rel">Relationship to you</label>
          <select id="np-rel" value={rel} onChange={(e) => setRel(e.target.value)}>
            {(relationships.includes(rel) ? relationships : [rel, ...relationships]).map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="np-phone">Phone / WhatsApp</label>
          <input id="np-phone" type="tel" placeholder="+94 7X XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="np-lang">Preferred language</label>
          <select id="np-lang" value={lang} onChange={(e) => setLang(e.target.value as Language)}>
            {(Object.keys(languageLabel) as Language[]).map((l) => (
              <option key={l} value={l}>
                {languageLabel[l]}
              </option>
            ))}
          </select>
        </div>
        {places.length > 0 && (
          <div className="field full">
            <span className="fp-label">Usual places</span>
            <div className="fp-checks">
              {places.map((pl) => (
                <label key={pl.id}>
                  <input
                    type="checkbox"
                    checked={linked.includes(pl.id)}
                    onChange={(e) => setLinked((l) => (e.target.checked ? [...l, pl.id] : l.filter((x) => x !== pl.id)))}
                  />{" "}
                  {pl.label}
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="fp-hint">
        {initial && initial.phone !== phone.trim()
          ? "New number: we'll send a new welcome message asking for their consent before the next visit."
          : "They get a welcome message before the first visit, asking for their consent."}
      </p>
      {err && <p className="fp-err">Please add a name and phone number.</p>}
      <div className="fp-actions">
        {onRemove && (
          <RemoveButton what="person" onRemove={onRemove} />
        )}
        {onCancel && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={busy}>
          {busy ? "Saving…" : saveLabel}
        </button>
      </div>
    </div>
  );
}
