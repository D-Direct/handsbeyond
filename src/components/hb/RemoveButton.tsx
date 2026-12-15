"use client";

import { useState } from "react";

/** "Remove" link in an edit dialog, with a second click to confirm. */
export function RemoveButton({ what, onRemove }: { what: "person" | "place"; onRemove: () => void | Promise<void> }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!confirm)
    return (
      <button type="button" className="fp-remove" onClick={() => setConfirm(true)}>
        Remove {what}
      </button>
    );
  return (
    <span className="fp-remove-confirm">
      Remove this {what}? Past requests keep it.
      <button
        type="button"
        className="fp-remove"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onRemove();
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Removing…" : "Yes, remove"}
      </button>
      <button type="button" className="fp-remove-no" onClick={() => setConfirm(false)}>
        Keep
      </button>
    </span>
  );
}
