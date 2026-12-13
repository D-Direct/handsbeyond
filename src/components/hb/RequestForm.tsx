"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { site } from "@/config/site";
import type { RequestPrefill } from "@/lib/hbEvents";
import { saveDrafts, useFamilyPlaces } from "@/lib/useFamilyPlaces";
import { createCustomer, signOut, useAuth } from "@/lib/useAuth";
import { db } from "@/lib/supabase";
import { allGroups } from "@/data/services";
import { languageLabel, nearestAgentArea } from "@/data/familyPlaces";
import { authMessage, signInWithGoogle } from "./SignInForm";
import { PersonFields } from "./PersonFields";
import { PlaceFields } from "./PlaceFields";

/**
 * Home page request form.
 *  - Customers: saves a booking request in the database (table `bookings`,
 *    status "requested"), for a saved person and place. Visitors who aren't
 *    signed in create their account here in the same step.
 *  - "Join as a local agent": saves to the `interest` table (no account).
 */

/** Options in "What do you need help with?" (task group slugs). */
const options = [
  ["look-after-family", "Look after family (Welfare / Hospital / Care)"],
  ["look-after-my-home", "Look after my home (House check / Cleaning / Repairs)"],
  ["manage-my-property", "Manage my property (Inspection / Construction / Rental)"],
  ["run-an-errand", "Run an errand (Groceries / Medicine / Ship abroad)"],
  ["handle-paperwork", "Handle paperwork (Land Registry / Notary / Utilities)"],
  ["get-around", "Get around (Airport pickup / Driver for the day)"],
  ["something-else", "Something else (tell us what you need)"],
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

const isDraft = (id: string) => id.startsWith("draft-");

/** The group and task for a task slug, e.g. "welfare-visit". */
function findTaskBySlug(slug: string) {
  for (const g of allGroups) {
    const t = g.tasks.find((x) => x.slug === slug);
    if (t) return { groupSlug: g.slug, taskId: t.id };
  }
  return null;
}

/** "2026-12-20T10:00" typed as Sri Lanka time -> a full date-time for the database. */
const sriLankaTime = (v: string) => new Date(`${v}:00+05:30`).toISOString();

/** Today in Sri Lanka, as the earliest date the picker allows. */
const minDate = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 16);

type Status = "idle" | "sending" | "done" | "error";

export function RequestForm() {
  const { ready, user, customer } = useAuth();
  const [status, setStatus] = useState<Status>("idle");
  const [errMsg, setErrMsg] = useState("");
  const [name, setName] = useState("");
  const [reference, setReference] = useState("");
  const [groupSlug, setGroupSlug] = useState<string>(options[0][0]);
  const [taskId, setTaskId] = useState<number | "">("");
  const [googleErr, setGoogleErr] = useState("");
  // A task was already chosen on the page ("Request this task"): show it, not the two drop-downs.
  const [fixedTask, setFixedTask] = useState(false);
  const details = useRef<HTMLTextAreaElement>(null);
  // Who is this for, and where (the customer's saved people and places).
  const { parties, places, addParty, addPlace } = useFamilyPlaces();
  const [forId, setForId] = useState("");
  const [atId, setAtId] = useState("");
  const [pickErr, setPickErr] = useState(false);
  const person = parties.find((p) => p.id === forId);
  const place = places.find((l) => l.id === atId);

  const isAgent = groupSlug === "agent";
  const groupTasks = allGroups.find((g) => g.slug === groupSlug)?.tasks ?? [];
  const task = groupTasks.find((t) => t.id === taskId) ?? groupTasks[0];
  const needPerson = !!task?.needsPerson;
  const needPlace = !!task?.needsPlace;

  // Coming from Family & Places: /?for=<person>&at=<place>#request
  // Coming back from signing in: /?task=<task slug>#request
  useEffect(() => {
    // Read after the first paint (the page is pre-built without the address bar).
    const timer = window.setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      const picked = findTaskBySlug(q.get("task") || "");
      if (picked) {
        setGroupSlug(picked.groupSlug);
        setTaskId(picked.taskId);
        setFixedTask(true);
      }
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
      const picked = p.task ? findTaskBySlug(p.task) : null;
      if (picked) {
        setGroupSlug(picked.groupSlug);
        setTaskId(picked.taskId);
        setFixedTask(true);
      } else if (p.category) {
        setGroupSlug(aliases[p.category] ?? p.category);
        setTaskId("");
        setFixedTask(false);
      }
      if (p.details !== undefined && details.current) details.current.value = p.details;
    };
    window.addEventListener("hb:prefill", onPrefill);
    return () => window.removeEventListener("hb:prefill", onPrefill);
  }, []);

  async function saveAgentInterest(f: FormData) {
    const { error } = await db()
      .from("interest")
      .insert({
        role: "agent",
        name: String(f.get("name") || "").trim(),
        email: String(f.get("email") || "").trim(),
        phone: String(f.get("phone") || "").trim() || null,
        country: String(f.get("country") || "").trim() || null,
        message: String(f.get("details") || "").trim() || null,
        consent: f.get("consent") === "on",
        source_page: window.location.pathname,
      });
    if (error) throw error;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("website")) return setStatus("done"); // spam trap
    setErrMsg("");
    setName(customer?.full_name ?? String(f.get("name") || "").trim());
    if (isAgent) {
      setStatus("sending");
      try {
        await saveAgentInterest(f);
        setStatus("done");
      } catch {
        setStatus("error");
      }
      return;
    }
    if (!task || (needPerson && !person) || (needPlace && !place)) {
      setPickErr(true);
      return;
    }
    setStatus("sending");
    try {
      // 1. Account: create one if needed, then the customer details.
      let u = user;
      let c = customer;
      if (!u) {
        const { data, error } = await db().auth.signUp({
          email: String(f.get("email") || "").trim(),
          password: String(f.get("password") || ""),
          options: { data: { name: String(f.get("name") || "").trim() } },
        });
        if (error) {
          setErrMsg(authMessage(error));
          return setStatus("error");
        }
        if (!data.user || !data.session) {
          setErrMsg("Please check your email and click the link to confirm your address, then sign in to send your request.");
          return setStatus("error");
        }
        u = data.user;
      }
      if (!c) {
        c = await createCustomer(u, {
          full_name: String(f.get("name") || "").trim(),
          phone: String(f.get("phone") || "").trim(),
          country: String(f.get("country") || "").trim(),
        });
      }
      // 2. People and places added before signing up.
      let partyId = person?.id ?? null;
      let placeId = place?.id ?? null;
      const draftP = partyId && isDraft(partyId) ? [partyId] : [];
      const draftL = [placeId, ...(person?.place_ids ?? [])].filter((x): x is string => !!x && isDraft(x));
      if (draftP.length || draftL.length) {
        const ids = await saveDrafts(c.id, draftP, draftL);
        if (partyId) partyId = ids.get(partyId) ?? partyId;
        if (placeId) placeId = ids.get(placeId) ?? placeId;
      }
      // 3. The request itself. The id is made here because the database
      // only lets a customer read a booking back once it has been saved.
      const id = crypto.randomUUID();
      const { error } = await db()
        .from("bookings")
        .insert({
          id,
          customer_id: c.id,
          task_id: task.id,
          receiving_party_id: partyId,
          place_id: placeId,
          scheduled_start: sriLankaTime(String(f.get("when"))),
          is_urgent: groupSlug === "urgent-help",
          notes: String(f.get("details") || "").trim() || null,
          created_by: u.id,
        });
      if (error) throw error;
      const saved = await db().from("bookings").select("reference").eq("id", id).maybeSingle();
      setReference((saved.data?.reference as string | undefined) ?? "");
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="form-card" role="status">
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 400, margin: "0 0 8px" }}>Thank you{name ? `, ${name}` : ""}.</h3>
        <p className="muted" style={{ margin: 0 }}>
          {isAgent ? (
            "We've received your details and will be in touch about joining as an agent."
          ) : (
            <>
              We&apos;ve received your request{reference ? <> (reference <b>{reference}</b>)</> : null}. We confirm availability and exact cost before anything is booked.{" "}
              <Link href="/account/" style={{ color: "var(--green)", fontWeight: 700 }}>
                See your requests →
              </Link>
            </>
          )}
        </p>
      </div>
    );
  }

  // Contact details are only asked for when we don't have them yet.
  const askContact = isAgent || !customer;
  const askAccount = !isAgent && !user;
  // A task picked on the page shows as a summary instead of the two drop-downs.
  const showTask = fixedTask && !!task && !isAgent;
  // Where to come back to after signing in: this form, with the same task picked.
  const back = task ? `/?task=${encodeURIComponent(task.slug)}#request` : "/#request";

  return (
    <form className="form-card" id="request-form" onSubmit={onSubmit}>
      <div className="form-grid">
        {askAccount && ready && (
          <div className="field full req-signin">
            <p className="req-signin-q">
              <b>Already have an account?</b> Sign in and we&apos;ll fill in your details.
            </p>
            <div className="req-signin-btns">
              <Link className="btn btn-outline btn-sm" href={`/sign-in/?next=${encodeURIComponent(back)}`}>
                Sign in
              </Link>
              {site.googleSignIn && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={async () => {
                    setGoogleErr("");
                    const error = await signInWithGoogle(back);
                    if (error) setGoogleErr(authMessage(error));
                  }}
                >
                  <span aria-hidden="true" className="acct-g">G</span> Continue with Google
                </button>
              )}
            </div>
            {googleErr && (
              <p className="fp-err" role="alert">
                {googleErr}
              </p>
            )}
            <p className="req-signin-new">
              <b>New here?</b> Just fill in the form below. It creates your account when you send your request.
            </p>
          </div>
        )}
        {!isAgent && ready && customer && (
          <p className="field full fp-hint" style={{ margin: 0 }}>
            Requesting as <b>{customer.full_name}</b> ({customer.email ?? user?.email}).{" "}
            <button type="button" className="acct-link" onClick={() => signOut()}>
              Not you? Sign out
            </button>
          </p>
        )}
        {showTask && (
          <div className="field full req-task">
            <span className="req-task-label">Your task</span>
            <span className="req-task-name">
              <b>{task.name}</b> · {allGroups.find((g) => g.slug === groupSlug)?.name}
            </span>
            <button type="button" className="acct-link" onClick={() => setFixedTask(false)}>
              Change
            </button>
          </div>
        )}
        {askContact && (
          <>
            <div className="field">
              <label htmlFor="name">Your name</label>
              <input id="name" name="name" type="text" placeholder="e.g., Kasun Perera" autoComplete="name" required />
            </div>
            <div className="field">
              <label htmlFor="country">Where you live now</label>
              <input id="country" name="country" type="text" placeholder="e.g., Singapore, London, Melbourne" autoComplete="country-name" />
            </div>
            {(isAgent || !user) && (
              <div className="field">
                <label htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
              </div>
            )}
            <div className="field">
              <label htmlFor="phone">WhatsApp number</label>
              <input id="phone" name="phone" type="tel" placeholder="+65 / +44 / +61 / +1" autoComplete="tel" required />
            </div>
          </>
        )}
        {askAccount && (
          <div className="field full">
            <label htmlFor="password">Create a password for your account</label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" />
            <small className="muted">
              Your account keeps your family, places and requests in one place.
            </small>
          </div>
        )}
        {!showTask && (
          <>
          <div className="field">
            <label htmlFor="category">What do you need help with?</label>
            <select
              id="category"
              name="category"
              value={groupSlug}
              onChange={(e) => {
                setGroupSlug(e.target.value);
                setTaskId("");
              }}
            >
              {options.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
            {!isAgent && (
              <div className="field">
                <label htmlFor="task">Which task?</label>
                <select id="task" name="task" value={task?.id ?? ""} onChange={(e) => setTaskId(Number(e.target.value))}>
                  {groupTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        )}
        {!isAgent && (
          <>
            <div className="field">
              <label htmlFor="for-whom">Who is this for?{needPerson ? "" : " (optional)"}</label>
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
            <div className="field">
              <label htmlFor="when">Preferred date &amp; time (Sri Lanka time)</label>
              <input id="when" name="when" type="datetime-local" min={minDate()} required />
            </div>
            {forId === "new" && (
              <div className="field full fp-inline">
                <PersonFields
                  places={places}
                  saveLabel="Add this person"
                  onCancel={() => setForId("")}
                  onSave={async (p) => {
                    const np = await addParty(p);
                    setForId(np.id);
                    if (np.place_ids.length) setAtId(np.place_ids[0]);
                  }}
                />
              </div>
            )}
            <div className="field full">
              <label htmlFor="where">Where should the agent go?{needPlace ? "" : " (optional)"}</label>
              <select id="where" value={atId} onChange={(e) => setAtId(e.target.value)}>
                <option value="">Choose a place…</option>
                {places.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}: {l.address_line}
                  </option>
                ))}
                <option value="new">+ A new place (drop a map pin)</option>
              </select>
              {place && <small className="muted">📍 Pinned · {nearestAgentArea(place)}</small>}
            </div>
            {atId === "new" && (
              <div className="field full fp-inline">
                <PlaceFields
                  others={places}
                  saveLabel="Add this place"
                  onCancel={() => setAtId("")}
                  onSave={async (p) => setAtId((await addPlace(p)).id)}
                />
              </div>
            )}
            {pickErr && ((needPerson && !person) || (needPlace && !place)) && (
              <p className="field full fp-err" role="alert">
                Please choose {needPerson && !person ? "who this is for" : ""}
                {needPerson && !person && needPlace && !place ? " and " : ""}
                {needPlace && !place ? "where the agent should go" : ""}.
              </p>
            )}
            {customer && (
              <p className="field full fp-hint" style={{ marginTop: -6 }}>
                <Link href="/family-and-places/" style={{ color: "var(--green)", fontWeight: 700 }}>
                  Manage Family &amp; Places →
                </Link>
              </p>
            )}
          </>
        )}
        <div className="field full">
          <label htmlFor="details">{isAgent ? "Tell us about yourself (optional)" : "Task details"}</label>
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
              {errMsg || (
                <>
                  Sorry, that didn&apos;t go through. Please try again, or email us at <a href={`mailto:${site.email}`} style={{ textDecoration: "underline" }}>{site.email}</a>.
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
