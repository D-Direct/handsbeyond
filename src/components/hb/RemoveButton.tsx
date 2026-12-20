"use client";

import { useState } from "react";
import { useT } from "@/i18n/client";

/** "Remove" link in an edit dialog, with a second click to confirm. */
export function RemoveButton({ what, onRemove }: { what: "person" | "place"; onRemove: () => void | Promise<void> }) {
  const t = useT();
  const word = t(what === "person" ? "extra_removebutton.person" : "extra_removebutton.place");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!confirm)
    return (
      <button type="button" className="fp-remove" onClick={() => setConfirm(true)}>
        {t("components_hb_removebutton.001", { what: word })}
      </button>
    );
  return (
    <span className="fp-remove-confirm">
      {t("components_hb_removebutton.002", { what: word })}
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
        {busy ? t("components_hb_removebutton.003") : t("components_hb_removebutton.004")}
      </button>
      <button type="button" className="fp-remove-no" onClick={() => setConfirm(false)}>
        {t("components_hb_removebutton.005")}
      </button>
    </span>
  );
}
