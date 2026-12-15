"use client";

import { useState } from "react";
import { RemoveButton } from "./RemoveButton";
import { MapPicker, type LatLng } from "./MapPicker";
import { nearestAgentArea, placeTypeLabel, type Place, type PlaceType } from "@/data/familyPlaces";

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
  saveLabel = "Save place",
}: {
  others: Place[];
  initial?: NewPlace;
  onSave: (p: NewPlace) => void | Promise<void>;
  onCancel?: () => void;
  /** Shown when editing: hides the place from the lists. */
  onRemove?: () => void | Promise<void>;
  saveLabel?: string;
}) {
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
          <label htmlFor="nl-label">Label</label>
          <input id="nl-label" placeholder="e.g. Parents' home" value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="nl-type">Type</label>
          <select id="nl-type" value={type} onChange={(e) => setType(e.target.value as PlaceType)}>
            {(Object.keys(placeTypeLabel) as PlaceType[]).map((t) => (
              <option key={t} value={t}>
                {placeTypeLabel[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="field full">
          <label htmlFor="nl-addr">Address</label>
          <input id="nl-addr" placeholder="House no, road, town" value={addr} onChange={(e) => setAddr(e.target.value)} />
        </div>
        <div className="field full">
          <span className="fp-label">
            Map pin <span className="fp-hint-inline">(search, or tap the map where the agent should go; drag the pin to adjust)</span>
          </span>
          <MapPicker
            value={pin}
            onChange={setPin}
            onFound={(a) => setAddr((cur) => (cur.trim() ? cur : a))}
            others={others.map((o) => ({ lat: o.lat, lng: o.lng }))}
          />
          <div className="fp-mapinfo">
            <span>{pin ? `Pin: ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}` : "No pin yet"}</span>
            {pin && <span>{nearestAgentArea(pin)} (straight line)</span>}
          </div>
        </div>
        <div className="field full">
          <label htmlFor="nl-land">Landmarks / directions for the agent</label>
          <textarea id="nl-land" rows={2} placeholder="e.g. Blue gate after the temple" value={landmarks} onChange={(e) => setLandmarks(e.target.value)} />
        </div>
      </div>
      {err && <p className="fp-err">Please add a label, an address and a map pin.</p>}
      <div className="fp-actions">
        {onRemove && <RemoveButton what="place" onRemove={onRemove} />}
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
