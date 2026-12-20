"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { db } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import { createCustomer, refreshCustomer, signOut, useAuth, type Customer } from "@/lib/useAuth";
import { nextPath } from "@/lib/nextPath";
import { goToOtherAppIfNeeded } from "@/lib/otherApps";
import { CurrencyPicker } from "@/components/Currency";

type Booking = {
  id: string;
  reference: string;
  status: string;
  scheduled_start: string;
  is_urgent: boolean;
  tasks: { name_en: string } | null;
  receiving_parties: { full_name: string } | null;
  places: { label: string } | null;
};

/** Plain-English booking status (database enum booking_status). */
const statusLabel: Record<string, string> = {
  requested: "Request received",
  offered: "Finding an agent",
  awaiting_customer: "Waiting for you",
  confirmed: "Confirmed",
  on_the_way: "Agent on the way",
  in_progress: "In progress",
  done: "Done",
  closed: "Closed",
  disputed: "Under review",
  cancelled: "Cancelled",
  no_agent_found: "Not available yet",
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Colombo" }) + " (Sri Lanka time)";

/** Name, WhatsApp number and country. Used for first-time details and for edits. */
function DetailsForm({ initial, onDone, submitLabel }: { initial: Partial<Customer>; onDone: (d: { full_name: string; phone: string; country: string }) => Promise<void>; submitLabel: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErr("");
    try {
      await onDone({
        full_name: String(f.get("name") || "").trim(),
        phone: String(f.get("phone") || "").trim(),
        country: String(f.get("country") || "").trim(),
      });
    } catch {
      setErr(`Sorry, that didn't save. Please try again, or email us at ${site.email}.`);
    }
    setBusy(false);
  }
  return (
    <form onSubmit={onSubmit} className="form-grid acct-form">
      <div className="field full">
        <label htmlFor="name">Your full name</label>
        <input id="name" name="name" defaultValue={initial.full_name ?? ""} autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="phone">WhatsApp number</label>
        <input id="phone" name="phone" type="tel" defaultValue={initial.phone ?? ""} autoComplete="tel" required placeholder="+94 / +65 / +44 / +971" />
      </div>
      <div className="field">
        <label htmlFor="country">Country you live in</label>
        <input id="country" name="country" defaultValue={initial.country ?? ""} autoComplete="country-name" placeholder="e.g., Sri Lanka, Singapore, UK" />
      </div>
      {err && (
        <p className="field full fp-err" role="alert">
          {err}
        </p>
      )}
      <div className="field full">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

/**
 * First sign-in with Google: the login exists but has no customer or agent
 * details yet. Agents and admins are sent to their own apps first; everyone
 * else picks "need help" or "work as an agent", like email sign-up.
 */
function FinishSetup({ user }: { user: User }) {
  const [checked, setChecked] = useState(false);
  // ?as=agent: they chose "work as an agent" before signing in with Google.
  const [kind, setKind] = useState<"customer" | "agent">(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("as") === "agent" ? "agent" : "customer",
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    goToOtherAppIfNeeded().then((away) => {
      if (live && !away) setChecked(true);
    });
    return () => {
      live = false;
    };
  }, []);

  if (!checked) return <p className="muted">Loading…</p>;

  const meta = user.user_metadata as { full_name?: string; name?: string };
  const agent = kind === "agent";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const full_name = String(f.get("name") || "").trim();
    const phone = String(f.get("phone") || "").trim();
    setBusy(true);
    setErr("");
    try {
      if (agent) {
        // Turns this new login into an agent application; only the team can approve it.
        const { error } = await db().rpc("become_agent", { p_full_name: full_name, p_phone: phone });
        if (error) throw error;
        if (await goToOtherAppIfNeeded("/join/profile/")) return;
        throw new Error("not sent on");
      }
      await createCustomer(user, { full_name, phone, country: String(f.get("country") || "").trim() });
      const next = nextPath("/account/");
      if (next !== "/account/") window.location.replace(next);
    } catch {
      setErr(`Sorry, that didn't save. Please try again, or email us at ${site.email}.`);
      setBusy(false);
    }
  }

  return (
    <div className="form-card acct-card">
      <h2 className="acct-h">Finish setting up your account</h2>
      <p className="muted">Signed in as {user.email}. We just need a few details so {agent ? "our team" : "agents and our team"} can reach you.</p>
      <fieldset className="acct-kind">
        <legend>What would you like to do?</legend>
        <label className={!agent ? "on" : ""}>
          <input type="radio" name="kind" value="customer" checked={!agent} onChange={() => setKind("customer")} />
          <strong>I need help</strong>
          <span>Book visits, errands and help at home in Sri Lanka, for yourself, your family or your property.</span>
        </label>
        <label className={agent ? "on" : ""}>
          <input type="radio" name="kind" value="agent" checked={agent} onChange={() => setKind("agent")} />
          <strong>I want to work as an agent</strong>
          <span>Earn by helping families in your area. We check and approve every agent.</span>
        </label>
      </fieldset>
      <form onSubmit={onSubmit} className="form-grid acct-form">
        <div className="field full">
          <label htmlFor="name">Your full name</label>
          <input id="name" name="name" defaultValue={meta.full_name ?? meta.name ?? ""} autoComplete="name" required />
        </div>
        <div className={agent ? "field full" : "field"}>
          <label htmlFor="phone">WhatsApp number</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" required placeholder={agent ? "e.g., +94 77 123 4567" : "+94 / +65 / +44 / +971"} />
        </div>
        {!agent && (
          <div className="field">
            <label htmlFor="country">Country you live in</label>
            <input id="country" name="country" autoComplete="country-name" placeholder="e.g., Sri Lanka, Singapore, UK" />
          </div>
        )}
        <div className="field full">
          <label className="acct-check">
            <input type="checkbox" name="consent" required />
            <span>
              I agree that {site.name} may store these details and contact me about {agent ? "my application to become an agent" : "my requests"}, as described in the{" "}
              <Link href="/privacy/">privacy notice</Link>.
            </span>
          </label>
        </div>
        {err && (
          <p className="field full fp-err" role="alert">
            {err}
          </p>
        )}
        <div className="field full">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Please wait…" : agent ? "Create my agent account" : "Save and continue"}
          </button>
        </div>
        {agent && (
          <p className="field full acct-small">
            Next, you&apos;ll add your details in the agent app. Your account shows as &ldquo;Pending approval&rdquo; until our team has checked them.
          </p>
        )}
      </form>
    </div>
  );
}

/** The signed-in customer's requests (My account and My Requests pages). */
export function RequestsList({ customerId }: { customerId: string }) {
  const [bookings, setBookings] = useState<Booking[] | null>(null);

  useEffect(() => {
    db()
      .from("bookings")
      .select("id, reference, status, scheduled_start, is_urgent, tasks(name_en), receiving_parties(full_name), places(label)")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .then(({ data }) => setBookings((data as unknown as Booking[]) ?? []));
  }, [customerId]);

  return (
    <section className="form-card acct-card" aria-labelledby="acct-requests">
      <div className="acct-head">
        <h2 id="acct-requests" className="acct-h">
          Your requests
        </h2>
        <Link className="btn btn-primary btn-sm" href="/#services">
          New request ↗
        </Link>
      </div>
      {bookings === null ? (
        <p className="muted">Loading…</p>
      ) : bookings.length === 0 ? (
        <p className="muted">No requests yet.</p>
      ) : (
        <ul className="acct-list">
          {bookings.map((b) => (
            <li key={b.id}>
              <Link className="acct-job-link" href={`/account/job/?id=${b.id}`}>
                <b>{b.tasks?.name_en ?? "Request"}</b>
              </Link>
              {b.is_urgent && <span className="fp-tag warn">Urgent</span>}
              <span className="fp-tag">{statusLabel[b.status] ?? b.status}</span>
              <span className="fp-sub">
                {b.reference} · {when(b.scheduled_start)}
                {b.receiving_parties ? ` · for ${b.receiving_parties.full_name}` : ""}
                {b.places ? ` · at ${b.places.label}` : ""}
              </span>
              <Link className="acct-link acct-job-open" href={`/account/job/?id=${b.id}`}>
                {b.status === "awaiting_customer" || b.status === "done" ? "Answer now →" : "View →"}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** My Requests page: only the requests list, for signed-in customers. */
export function MyRequestsView() {
  const { ready, user, customer } = useAuth();
  if (!ready) return <p className="muted">Loading…</p>;
  if (!user)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>Please sign in to see your requests.</p>
        <Link className="btn btn-primary" href="/sign-in/?next=/my-requests/">
          Sign in or create an account
        </Link>
      </div>
    );
  // Account not finished yet (e.g. first Google sign-in): finish it on My account.
  if (!customer)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>Please finish setting up your account first.</p>
        <Link className="btn btn-primary" href="/account/">
          Go to My account
        </Link>
      </div>
    );
  return <RequestsList customerId={customer.id} />;
}

export function AccountView() {
  const { ready, user, customer } = useAuth();
  const [editing, setEditing] = useState(false);

  // Back from Google sign-in with somewhere to go (e.g. a task request): carry on there.
  const next = typeof window === "undefined" ? "/account/" : nextPath("/account/");
  useEffect(() => {
    if (customer && next !== "/account/") window.location.replace(next);
  }, [customer, next]);

  if (!ready || (customer && next !== "/account/")) return <p className="muted">Loading…</p>;

  if (!user)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>Please sign in to see your account.</p>
        <Link className="btn btn-primary" href="/sign-in/?next=/account/">
          Sign in or create an account
        </Link>
      </div>
    );

  // Signed in for the first time (e.g. with Google): ask for the remaining details.
  if (!customer) return <FinishSetup user={user} />;

  return (
    <div className="acct-grid">
      <section className="form-card acct-card" aria-labelledby="acct-details">
        <div className="acct-head">
          <h2 id="acct-details" className="acct-h">
            Your details
          </h2>
          {!editing && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
        </div>
        {editing ? (
          <DetailsForm
            initial={customer}
            submitLabel="Save changes"
            onDone={async (d) => {
              const { error } = await db()
                .from("customers")
                .update({ full_name: d.full_name, phone: d.phone || null, country: d.country || null })
                .eq("id", customer.id);
              if (error) throw error;
              await refreshCustomer();
              setEditing(false);
            }}
          />
        ) : (
          <dl className="acct-dl">
            <dt>Name</dt>
            <dd>{customer.full_name}</dd>
            <dt>Email</dt>
            <dd>{customer.email ?? user.email}</dd>
            <dt>WhatsApp</dt>
            <dd>{customer.phone || "—"}</dd>
            <dt>Lives in</dt>
            <dd>{customer.country || "—"}</dd>
            <dt>Show prices in</dt>
            <dd>
              <CurrencyPicker id="currency-account" />{" "}
              <span className="muted" style={{ fontSize: "0.85rem" }}>Prices are charged in LKR; other currencies show an estimate.</span>
            </dd>
          </dl>
        )}
        <div className="fp-actions" style={{ justifyContent: "flex-start" }}>
          <Link className="btn btn-outline btn-sm" href="/family-and-places/">
            Family &amp; Places →
          </Link>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={async () => {
              await signOut();
              window.location.replace("/");
            }}
          >
            Sign out
          </button>
        </div>
      </section>

      <RequestsList customerId={customer.id} />
    </div>
  );
}
