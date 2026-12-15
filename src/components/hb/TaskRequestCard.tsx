"use client";

import { useState } from "react";
import Link from "next/link";
import type { HomeTask } from "@/data/homeServices";
import { useAuth } from "@/lib/useAuth";
import { useFamilyPlaces } from "@/lib/useFamilyPlaces";
import { minDate, saveRequest } from "@/lib/requests";

/** "Not in my list": the person describes who or where in the note instead. */
const OTHER = "other";

/**
 * "Request this task" for signed-in customers, inside the task preview card:
 * when, who and where (from their saved family and places) and a note.
 * Visitors without an account use the full form further down the page.
 */
export function TaskRequestCard({ task, onClose }: { task: HomeTask; onClose: () => void }) {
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
          <b>Request sent{reference ? ` (${reference})` : ""}.</b> We confirm availability and exact cost before anything is booked.
        </p>
        <Link href="/account/" className="acct-link">See your requests →</Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !customer || !task.taskId) return;
    const f = new FormData(e.currentTarget);
    const note = String(f.get("note") || "").trim();
    if (forId === OTHER || atId === OTHER) {
      const missing = [forId === OTHER && "who it's for", atId === OTHER && "where"].filter(Boolean).join(" and ");
      if (!note) return setErr(`Please write ${missing} in the note.`);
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
      setErr("Sorry, that didn't go through. Please try again.");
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
          <label htmlFor="cr-when">When (Sri Lanka time)</label>
          <input id="cr-when" name="when" type="datetime-local" min={minDate()} required />
        </div>
        <div className="field">
          <label htmlFor="cr-for">Who is it for?{task.needsPerson ? "" : " (optional)"}</label>
          <select id="cr-for" value={forId} onChange={(e) => pickPerson(e.target.value)} required={task.needsPerson}>
            <option value="">Choose…</option>
            {parties.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name} ({p.relationship})</option>
            ))}
            <option value={OTHER}>Someone else (say in the note)</option>
          </select>
        </div>
        <div className="field full">
          <label htmlFor="cr-at">Where?{task.needsPlace ? "" : " (optional)"}</label>
          <select id="cr-at" value={atId} onChange={(e) => setAtId(e.target.value)} required={task.needsPlace}>
            <option value="">Choose…</option>
            {places.map((l) => (
              <option key={l.id} value={l.id}>{l.label}: {l.address_line}</option>
            ))}
            <option value={OTHER}>Another place (say in the note)</option>
          </select>
        </div>
        <div className="field full">
          <label htmlFor="cr-note">Note for the team (optional)</label>
          <textarea id="cr-note" name="note" rows={2} placeholder="Anything the agent should know" />
        </div>
      </div>
      {err && <p className="card-req-err" role="alert">{err}</p>}
      <div className="card-req-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Sending…" : "Send request ↗"}</button>
        <button type="button" className="acct-link" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}
