"use client";

import { useState } from "react";
import { RemoveButton } from "./RemoveButton";
import { MapPicker, type LatLng } from "./MapPicker";
import { nearestAgentArea, placeTypeLabel, type Place, type PlaceType } from "@/data/familyPlaces";
import { useT } from "@/i18n/client";

type NewPlace = Omit<Place, "id">;

/**
 * Fields for adding a place with a map pin, or editing one (`initial`).
 * Not a <form>, so it can sit inside another form.
 */
export function PlaceFields({
  others,
  initial,
  onSave,
  onCancel,
  onRemove,
  saveLabel,
}: {
  others: Place[];
  initial?: NewPlace;
  onSave: (p: NewPlace) => void | Promise<void>;
  onCancel?: () => void;
  /** Shown when editing: hides the place from the lists. */
  onRemove?: () => void | Promise<void>;
  saveLabel?: string;
}) {
  const t = useT();
  const [label, setLabel] = useState(initial?.label ?? "");
  const [type, setType] = useState<PlaceType>(initial?.place_type ?? "home");
  const [addr, setAddr] = useState(initial?.address_line ?? "");
  const [landmarks, setLandmarks] = useState(initial?.landmarks ?? "");
  const [pin, setPin] = useState<LatLng | null>(initial ? { lat: initial.lat, lng: initial.lng } : null);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!label.trim() || !addr.trim() || !pin) return setErr(true);
    setBusy(true);
    try {
      await onSave({ label: label.trim(), place_type: type, address_line: addr.trim(), lat: +pin.lat.toFixed(6), lng: +pin.lng.toFixed(6), landmarks: landmarks.trim() || undefined });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fp-fields">
      <div className="form-grid">
        <div className="field">
          <label htmlFor="nl-label">{t("components_hb_placefields.002")}</label>
          <input id="nl-label" placeholder={t("components_hb_placefields.003")} value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="nl-type">{t("components_hb_placefields.004")}</label>
          <select id="nl-type" value={type} onChange={(e) => setType(e.target.value as PlaceType)}>
            {(Object.keys(placeTypeLabel) as PlaceType[]).map((pt) => (
              <option key={pt} value={pt}>
                {t(placeTypeLabel[pt])}
              </option>
            ))}
          </select>
        </div>
        <div className="field full">
          <label htmlFor="nl-addr">{t("components_hb_placefields.005")}</label>
          <input id="nl-addr" placeholder={t("components_hb_placefields.006")} value={addr} onChange={(e) => setAddr(e.target.value)} />
        </div>
        <div className="field full">
          {t.rich("components_hb_placefields.007", {
            span: (c, i) => (i === 0 ? <span className="fp-label">{c}</span> : <span className="fp-hint-inline">{c}</span>),
          })}
          <MapPicker
            value={pin}
            onChange={setPin}
            onFound={(a) => setAddr((cur) => (cur.trim() ? cur : a))}
            others={others.map((o) => ({ lat: o.lat, lng: o.lng }))}
          />
          <div className="fp-mapinfo">
            <span>{pin ? t("extra_placefields.pin", { lat: pin.lat.toFixed(5), lng: pin.lng.toFixed(5) }) : t("components_hb_placefields.008")}</span>
            {pin && <span>{t("components_hb_placefields.009", { area: nearestAgentArea(pin, t) })}</span>}
          </div>
        </div>
        <div className="field full">
          <label htmlFor="nl-land">{t("components_hb_placefields.010")}</label>
          <textarea id="nl-land" rows={2} placeholder={t("components_hb_placefields.011")} value={landmarks} onChange={(e) => setLandmarks(e.target.value)} />
        </div>
      </div>
      {err && <p className="fp-err">{t("components_hb_placefields.012")}</p>}
      <div className="fp-actions">
        {onRemove && <RemoveButton what="place" onRemove={onRemove} />}
        {onCancel && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>
            {t("components_hb_personfields.011")}
          </button>
        )}
        <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={busy}>
          {busy ? t("components_hb_accountview.018") : (saveLabel ?? t("components_hb_placefields.001"))}
        </button>
      </div>
    </div>
  );
}
