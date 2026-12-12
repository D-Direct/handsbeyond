"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { site } from "@/config/site";
import type { RequestPrefill } from "@/lib/hbEvents";
import { useFamilyPlaces } from "@/lib/useFamilyPlaces";
import { languageLabel, nearestAgentArea } from "@/data/familyPlaces";
import { PersonFields } from "./PersonFields";
import { PlaceFields } from "./PlaceFields";

/**
 * Home page request / early-access form.
 * Saves to the Supabase table `interest` (see supabase/interest.sql), the same
 * table as the Register interest page. Needs NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY (the anon key is safe to be public: the table
 * only allows adding rows, never reading them).
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Options in "What do you need help with?". value is saved in the `task` column. */
const options = [
  ["look-after-family", "Look after family (Welfare / Hospital / Care)"],
  ["look-after-my-home", "Look after my home (House check / Cleaning / Repairs)"],
  ["manage-my-property", "Manage my property (Inspection / Construction / Rental)"],
  ["run-an-errand", "Run an errand (Groceries / Medicine / Ship abroad)"],
  ["handle-paperwork", "Handle paperwork (Land Registry / Notary / Utilities)"],
  ["get-around", "Get around (Airport pickup / Driver for the day)"],
  ["urgent-help", "Urgent help now"],
  ["agent", "Join as a local agent"],
] as const;

/** Short names used by other parts of the page, e.g. "family" -> "look-after-family". */
const aliases: Record<string, string> = {
  family: "look-after-family",
  home: "look-after-my-home",
  property: "manage-my-property",
  errands: "run-an-errand",
  paperwork: "handle-paperwork",
  travel: "get-around",
  urgent: "urgent-help",
};

type Status = "idle" | "sending" | "done" | "error";

export function RequestForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [name, setName] = useState("");
  const category = useRef<HTMLSelectElement>(null);
  const details = useRef<HTMLTextAreaElement>(null);
  // Who is this for, and where (PREVIEW: sample saved people and places).
  const { parties, places, addParty, addPlace } = useFamilyPlaces();
  const [forId, setForId] = useState("");
  const [atId, setAtId] = useState("");
  const [pickErr, setPickErr] = useState(false);
  const person = parties.find((p) => p.id === forId);
  const place = places.find((l) => l.id === atId);

  // Coming from Family & Places: /?for=p1&at=l1#request
  useEffect(() => {
    // Read after the first paint (the page is pre-built without the address bar).
    const timer = window.setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      if (q.get("for")) setForId(q.get("for")!);
      if (q.get("at")) setAtId(q.get("at")!);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const pickPerson = (id: string) => {
    setForId(id);
    const p = parties.find((x) => x.id === id);
    if (p && p.place_ids.length && !atId) setAtId(p.place_ids[0]);
  };

  // Filled in by "Request this task", "Request urgent help" and "Apply as an agent".
  useEffect(() => {
    const onPrefill = (e: Event) => {
      const p = (e as CustomEvent<RequestPrefill>).detail;
      if (p.category && category.current) category.current.value = aliases[p.category] ?? p.category;
      if (p.details !== undefined && details.current) details.current.value = p.details;
    };
    window.addEventListener("hb:prefill", onPrefill);
    return () => window.removeEventListener("hb:prefill", onPrefill);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("website")) return setStatus("done"); // spam trap
    const task = String(f.get("category") || "");
    const isAgent = task === "agent";
    if (!isAgent && (!person || !place)) {
      setPickErr(true);
      return;
    }
    const forWhom = !isAgent && person && place
      ? `For: ${person.full_name} (${person.relationship}, ${person.phone}, ${languageLabel[person.preferred_language]})\nAt: ${place.label}, ${place.address_line} (pin ${place.lat}, ${place.lng})${place.landmarks ? `\nDirections: ${place.landmarks}` : ""}\n`
      : "";
    const row = {
      role: task === "agent" ? "agent" : "customer",
      name: String(f.get("name") || "").trim(),
      email: String(f.get("email") || "").trim(),
      phone: String(f.get("phone") || "").trim() || null,
      country: String(f.get("country") || "").trim() || null,
      area: place ? place.address_line : null,
      task: task === "agent" ? null : task || null,
      message: (forWhom + String(f.get("details") || "").trim()).trim() || null,
      consent: f.get("consent") === "on",
      source_page: window.location.pathname,
    };
    setName(row.name);
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.warn("Request form: Supabase is not configured yet.", row);
      return setStatus("error");
    }
    setStatus("sending");
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/interest`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(row),
      });
      setStatus(res.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="form-card" role="status">
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 400, margin: "0 0 8px" }}>Thank you{name ? `, ${name}` : ""}.</h3>
        <p className="muted" style={{ margin: 0 }}>
          We&apos;ve received your request. We confirm availability and exact cost before anything is booked.
        </p>
      </div>
    );
  }

  return (
    <form className="form-card" id="request-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" type="text" placeholder="e.g., Kasun Perera" autoComplete="name" required />
        </div>
        <div className="field">
          <label htmlFor="country">Where you live now</label>
          <input id="country" name="country" type="text" placeholder="e.g., Singapore, London, Melbourne" autoComplete="country-name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="phone">WhatsApp number</label>
          <input id="phone" name="phone" type="tel" placeholder="+65 / +44 / +61 / +1" autoComplete="tel" required />
        </div>
        <div className="field">
          <label htmlFor="category">What do you need help with?</label>
          <select id="category" name="category" ref={category} defaultValue={options[0][0]}>
            {options.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="for-whom">Who is this for?</label>
          <select id="for-whom" value={forId} onChange={(e) => pickPerson(e.target.value)}>
            <option value="">Choose a person…</option>
            {parties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.relationship})
              </option>
            ))}
            <option value="new">+ Someone new</option>
          </select>
          {person && (
            <small className="muted">
              {person.phone} · {languageLabel[person.preferred_language]}
            </small>
          )}
        </div>
        {forId === "new" && (
          <div className="field full fp-inline">
            <PersonFields
              places={places}
              saveLabel="Add this person"
              onCancel={() => setForId("")}
              onSave={(p) => {
                const np = addParty(p);
                setForId(np.id);
                if (np.place_ids.length) setAtId(np.place_ids[0]);
              }}
            />
          </div>
        )}
        <div className="field full">
          <label htmlFor="where">Where should the agent go?</label>
          <select id="where" value={atId} onChange={(e) => setAtId(e.target.value)}>
            <option value="">Choose a place…</option>
            {places.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}: {l.address_line}
              </option>
            ))}
            <option value="new">+ A new place (drop a map pin)</option>
          </select>
          {place && (
            <small className="muted">
              📍 Pinned · {nearestAgentArea(place)}
            </small>
          )}
        </div>
        {atId === "new" && (
          <div className="field full fp-inline">
            <PlaceFields
              others={places}
              saveLabel="Add this place"
              onCancel={() => setAtId("")}
              onSave={(p) => setAtId(addPlace(p).id)}
            />
          </div>
        )}
        {pickErr && (!person || !place) && (
          <p className="field full fp-err" role="alert">
            Please choose who this is for and where the agent should go.
          </p>
        )}
        <p className="field full fp-hint" style={{ marginTop: -6 }}>
          Preview: the lists show sample people and places, as a signed-in customer would see their own. <Link href="/family-and-places/" style={{ color: "var(--green)", fontWeight: 700 }}>Manage Family &amp; Places →</Link>
        </p>
        <div className="field full">
          <label htmlFor="details">Task details &amp; preferred timing</label>
          <textarea
            id="details"
            name="details"
            ref={details}
            rows={4}
            placeholder="Tell us who or what needs attention, and whether this is urgent, one-off, or monthly..."
          />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: "none" }} />
        <div className="field full">
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontWeight: 400, fontSize: "0.85rem", color: "var(--muted)" }}>
            <input type="checkbox" name="consent" required style={{ marginTop: 3, width: 16, height: 16, accentColor: "var(--green)" }} />
            <span>
              I agree that {site.name} may contact me about this and store these details as described in the{" "}
              <Link href="/privacy/" style={{ color: "var(--green)", textDecoration: "underline" }}>
                privacy notice
              </Link>
              .
            </span>
          </label>
        </div>
        <div className="field full">
          <button className="btn btn-primary" type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send request & get quote ↗"}
          </button>
          <small className="muted" style={{ textAlign: "center", marginTop: 4 }}>
            No payment required now · We confirm availability and exact cost first.
          </small>
          {status === "error" && (
            <p role="alert" style={{ color: "var(--urgent)", fontSize: "0.88rem", margin: "6px 0 0", textAlign: "center" }}>
              Sorry, that didn&apos;t go through. Please try again, or email us at <a href={`mailto:${site.email}`} style={{ textDecoration: "underline" }}>{site.email}</a>.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
