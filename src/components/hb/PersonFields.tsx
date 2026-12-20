"use client";

import { useState } from "react";
import { RemoveButton } from "./RemoveButton";
import { relationships, relationshipLabel, languageLabel, type Language, type ReceivingParty, type Place } from "@/data/familyPlaces";
import { useT } from "@/i18n/client";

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
  saveLabel,
}: {
  places: Place[];
  initial?: NewParty;
  onSave: (p: NewParty) => void | Promise<void>;
  onCancel?: () => void;
  /** Shown when editing: hides the person from the lists. */
  onRemove?: () => void | Promise<void>;
  saveLabel?: string;
}) {
  const t = useT();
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
          <label htmlFor="np-name">{t("components_hb_personfields.002")}</label>
          <input id="np-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="np-rel">{t("components_hb_personfields.003")}</label>
          <select id="np-rel" value={rel} onChange={(e) => setRel(e.target.value)}>
            {(relationships.includes(rel) ? relationships : [rel, ...relationships]).map((r) => (
              <option key={r} value={r}>
                {relationshipLabel(r, t)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="np-phone">{t("components_hb_personfields.004")}</label>
          <input id="np-phone" type="tel" placeholder={t("components_hb_personfields.005")} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="np-lang">{t("components_hb_personfields.006")}</label>
          <select id="np-lang" value={lang} onChange={(e) => setLang(e.target.value as Language)}>
            {(Object.keys(languageLabel) as Language[]).map((l) => (
              <option key={l} value={l}>
                {t(languageLabel[l])}
              </option>
            ))}
          </select>
        </div>
        {places.length > 0 && (
          <div className="field full">
            {t.rich("components_hb_personfields.007", { span: (c) => <span className="fp-label">{c}</span> })}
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
          ? t("components_hb_personfields.008")
          : t("components_hb_personfields.009")}
      </p>
      {err && <p className="fp-err">{t("components_hb_personfields.010")}</p>}
      <div className="fp-actions">
        {onRemove && (
          <RemoveButton what="person" onRemove={onRemove} />
        )}
        {onCancel && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>
            {t("components_hb_personfields.011")}
          </button>
        )}
        <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={busy}>
          {busy ? t("components_hb_accountview.018") : (saveLabel ?? t("components_hb_personfields.001"))}
        </button>
      </div>
    </div>
  );
}
