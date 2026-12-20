"use client";

import { useState } from "react";
import Link from "next/link";
import type { HomeTask } from "@/data/homeServices";
import { useAuth } from "@/lib/useAuth";
import { useFamilyPlaces } from "@/lib/useFamilyPlaces";
import { minDate, saveRequest } from "@/lib/requests";
import { relationshipLabel } from "@/data/familyPlaces";
import { useT } from "@/i18n/client";

/** "Not in my list": the person describes who or where in the note instead. */
const OTHER = "other";

/**
 * "Request this task" for signed-in customers, inside the task preview card:
 * when, who and where (from their saved family and places) and a note.
 * Visitors without an account use the full form further down the page.
 */
export function TaskRequestCard({ task, onClose }: { task: HomeTask; onClose: () => void }) {
  const t = useT();
  const { user, customer } = useAuth();
  const { parties, places } = useFamilyPlaces();
  const [forId, setForId] = useState("");
  const [atId, setAtId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [reference, setReference] = useState<string | null>(null);

  if (reference !== null) {
    return (
      <div className="card-req-done" role="status">
        <p>
          <b>
            {t("components_hb_taskrequestcard.003")}
            {reference ? ` (${reference})` : ""}.
          </b>{" "}
          {t("components_hb_taskrequestcard.002")}
        </p>
        {t.rich("components_hb_taskrequestcard.001", {
          Link: (c) => (
            <Link href={t.href("/account/")} className="acct-link">
              {c}
            </Link>
          ),
        })}
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !customer || !task.taskId) return;
    const f = new FormData(e.currentTarget);
    const note = String(f.get("note") || "").trim();
    if (forId === OTHER || atId === OTHER) {
      const missing = [forId === OTHER && t("extra_taskrequestcard.who"), atId === OTHER && t("extra_taskrequestcard.where")]
        .filter(Boolean)
        .join(t("extra_requestform.002"));
      if (!note) return setErr(t("components_hb_taskrequestcard.004", { missing }));
    }
    setErr("");
    setBusy(true);
    try {
      const ref = await saveRequest({
        customerId: customer.id,
        userId: user.id,
        taskId: task.taskId,
        partyId: forId && forId !== OTHER ? forId : null,
        placeId: atId && atId !== OTHER ? atId : null,
        when: String(f.get("when")),
        notes: note || null,
      });
      setReference(ref);
    } catch {
      setErr(t("components_hb_taskrequestcard.005"));
    }
    setBusy(false);
  }

  const pickPerson = (id: string) => {
    setForId(id);
    const p = parties.find((x) => x.id === id);
    if (p?.place_ids.length && !atId) setAtId(p.place_ids[0]);
  };

  return (
    <form className="card-req" onSubmit={onSubmit}>
      <div className="card-req-grid">
        <div className="field">
          <label htmlFor="cr-when">{t("components_hb_taskrequestcard.006")}</label>
          <input id="cr-when" name="when" type="datetime-local" min={minDate()} required />
        </div>
        <div className="field">
          <label htmlFor="cr-for">
            {t("components_hb_taskrequestcard.007")}
            {task.needsPerson ? "" : ` ${t("components_hb_requestform.025")}`}
          </label>
          <select id="cr-for" value={forId} onChange={(e) => pickPerson(e.target.value)} required={task.needsPerson}>
            <option value="">{t("components_hb_taskrequestcard.008")}</option>
            {parties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({relationshipLabel(p.relationship, t)})
              </option>
            ))}
            <option value={OTHER}>{t("components_hb_taskrequestcard.009")}</option>
          </select>
        </div>
        <div className="field full">
          <label htmlFor="cr-at">
            {t("components_hb_taskrequestcard.010")}
            {task.needsPlace ? "" : ` ${t("components_hb_requestform.025")}`}
          </label>
          <select id="cr-at" value={atId} onChange={(e) => setAtId(e.target.value)} required={task.needsPlace}>
            <option value="">{t("components_hb_taskrequestcard.008")}</option>
            {places.map((l) => (
              <option key={l.id} value={l.id}>{l.label}: {l.address_line}</option>
            ))}
            <option value={OTHER}>{t("components_hb_taskrequestcard.011")}</option>
          </select>
        </div>
        <div className="field full">
          <label htmlFor="cr-note">{t("components_hb_taskrequestcard.012")}</label>
          <textarea id="cr-note" name="note" rows={2} placeholder={t("components_hb_taskrequestcard.013")} />
        </div>
      </div>
      {err && <p className="card-req-err" role="alert">{err}</p>}
      <div className="card-req-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t("components_interestform.018") : t("components_hb_taskrequestcard.014")}</button>
        <button type="button" className="acct-link" onClick={onClose}>
          {t("components_hb_personfields.011")}
        </button>
      </div>
    </form>
  );
}
