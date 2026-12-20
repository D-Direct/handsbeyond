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
import { useT } from "@/i18n/client";
import type { TextKey, Translator } from "@/i18n/format";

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
const statusLabel: Record<string, TextKey> = {
  requested: "components_hb_accountview.001",
  offered: "components_hb_accountview.002",
  awaiting_customer: "components_hb_accountview.003",
  confirmed: "components_hb_accountview.004",
  on_the_way: "components_hb_accountview.005",
  in_progress: "components_hb_accountview.006",
  done: "components_hb_accountview.007",
  closed: "components_hb_accountview.008",
  disputed: "components_hb_accountview.009",
  cancelled: "components_hb_accountview.010",
  no_agent_found: "components_hb_accountview.011",
};

const when = (iso: string, t: Translator) =>
  `${t.date(iso, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })} ${t("components_hb_accountview.012")}`;

/** Name, WhatsApp number and country. Used for first-time details and for edits. */
function DetailsForm({ initial, onDone, submitLabel }: { initial: Partial<Customer>; onDone: (d: { full_name: string; phone: string; country: string }) => Promise<void>; submitLabel: string }) {
  const t = useT();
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
      setErr(t("components_hb_accountview.013", { email: site.email }));
    }
    setBusy(false);
  }
  return (
    <form onSubmit={onSubmit} className="form-grid acct-form">
      <div className="field full">
        <label htmlFor="name">{t("components_hb_accountview.014")}</label>
        <input id="name" name="name" defaultValue={initial.full_name ?? ""} autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="phone">{t("components_hb_accountview.015")}</label>
        <input id="phone" name="phone" type="tel" defaultValue={initial.phone ?? ""} autoComplete="tel" required placeholder="+94 / +65 / +44 / +971" />
      </div>
      <div className="field">
        <label htmlFor="country">{t("components_hb_accountview.016")}</label>
        <input id="country" name="country" defaultValue={initial.country ?? ""} autoComplete="country-name" placeholder={t("components_hb_accountview.017")} />
      </div>
      {err && (
        <p className="field full fp-err" role="alert">
          {err}
        </p>
      )}
      <div className="field full">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? t("components_hb_accountview.018") : submitLabel}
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
  const t = useT();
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

  if (!checked) return <p className="muted">{t("components_hb_accountview.019")}</p>;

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
      if (next !== t.href("/account/")) window.location.replace(next);
    } catch {
      setErr(t("components_hb_accountview.013", { email: site.email }));
      setBusy(false);
    }
  }

  return (
    <div className="form-card acct-card">
      <h2 className="acct-h">{t("components_hb_accountview.021")}</h2>
      <p className="muted">
        {t("components_hb_accountview.022", { email: user.email ?? "" })} {agent ? t("components_hb_accountview.024") : t("components_hb_accountview.025")} {t("components_hb_accountview.023")}
      </p>
      <fieldset className="acct-kind">
        <legend>{t("components_hb_accountview.026")}</legend>
        <label className={!agent ? "on" : ""}>
          <input type="radio" name="kind" value="customer" checked={!agent} onChange={() => setKind("customer")} />
          {t.rich("components_hb_accountview.027")}
        </label>
        <label className={agent ? "on" : ""}>
          <input type="radio" name="kind" value="agent" checked={agent} onChange={() => setKind("agent")} />
          {t.rich("components_hb_accountview.028")}
        </label>
      </fieldset>
      <form onSubmit={onSubmit} className="form-grid acct-form">
        <div className="field full">
          <label htmlFor="name">{t("components_hb_accountview.014")}</label>
          <input id="name" name="name" defaultValue={meta.full_name ?? meta.name ?? ""} autoComplete="name" required />
        </div>
        <div className={agent ? "field full" : "field"}>
          <label htmlFor="phone">{t("components_hb_accountview.015")}</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" required placeholder={agent ? "+94 77 123 4567" : "+94 / +65 / +44 / +971"} />
        </div>
        {!agent && (
          <div className="field">
            <label htmlFor="country">{t("components_hb_accountview.016")}</label>
            <input id="country" name="country" autoComplete="country-name" placeholder={t("components_hb_accountview.017")} />
          </div>
        )}
        <div className="field full">
          <label className="acct-check">
            <input type="checkbox" name="consent" required />
            <span>
              {t("components_hb_accountview.029", { siteName: site.name })} {agent ? t("components_hb_accountview.031") : t("components_hb_accountview.032")}
              {t.rich("components_hb_accountview.030", { Link: (c) => <Link href={t.href("/privacy/")}>{c}</Link> })}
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
            {busy ? t("components_hb_accountview.033") : agent ? t("components_hb_accountview.034") : t("components_hb_accountview.035")}
          </button>
        </div>
        {agent && (
          <p className="field full acct-small">
            {t("components_hb_accountview.036")}
          </p>
        )}
      </form>
    </div>
  );
}

/** The signed-in customer's requests (My account and My Requests pages). */
export function RequestsList({ customerId }: { customerId: string }) {
  const t = useT();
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
          {t("components_hb_accountview.038")}
        </h2>
        {t.rich("components_hb_accountview.037", {
          Link: (c) => (
            <Link className="btn btn-primary btn-sm" href={t.href("/#services")}>
              {c}
            </Link>
          ),
        })}
      </div>
      {bookings === null ? (
        <p className="muted">{t("components_hb_accountview.019")}</p>
      ) : bookings.length === 0 ? (
        <p className="muted">{t("components_hb_accountview.039")}</p>
      ) : (
        <ul className="acct-list">
          {bookings.map((b) => (
            <li key={b.id}>
              <Link className="acct-job-link" href={t.href(`/account/job/?id=${b.id}`)}>
                <b>{b.tasks?.name_en ?? t("components_hb_accountview.040")}</b>
              </Link>
              {b.is_urgent && <span className="fp-tag warn">{t("components_hb_accountview.041")}</span>}
              <span className="fp-tag">{statusLabel[b.status] ? t(statusLabel[b.status]) : b.status}</span>
              <span className="fp-sub">
                {b.reference} · {when(b.scheduled_start, t)}
                {b.receiving_parties ? ` ${t("components_hb_accountview.042", { full_name: b.receiving_parties.full_name })}` : ""}
                {b.places ? ` ${t("components_hb_accountview.043", { label: b.places.label })}` : ""}
              </span>
              <Link className="acct-link acct-job-open" href={t.href(`/account/job/?id=${b.id}`)}>
                {b.status === "awaiting_customer" || b.status === "done" ? t("components_hb_accountview.044") : t("components_hb_accountview.045")}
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
  const t = useT();
  const { ready, user, customer } = useAuth();
  if (!ready) return <p className="muted">{t("components_hb_accountview.019")}</p>;
  if (!user)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>{t("components_hb_accountview.047")}</p>
        {t.rich("components_hb_accountview.046", {
          Link: (c) => (
            <Link className="btn btn-primary" href={t.href(`/sign-in/?next=${t.href("/my-requests/")}`)}>
              {c}
            </Link>
          ),
        })}
      </div>
    );
  // Account not finished yet (e.g. first Google sign-in): finish it on My account.
  if (!customer)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>{t("components_hb_accountview.049")}</p>
        {t.rich("components_hb_accountview.048", {
          Link: (c) => (
            <Link className="btn btn-primary" href={t.href("/account/")}>
              {c}
            </Link>
          ),
        })}
      </div>
    );
  return <RequestsList customerId={customer.id} />;
}

export function AccountView() {
  const t = useT();
  const home = t.href("/account/");
  const { ready, user, customer } = useAuth();
  const [editing, setEditing] = useState(false);

  // Back from Google sign-in with somewhere to go (e.g. a task request): carry on there.
  const next = typeof window === "undefined" ? home : nextPath("/account/");
  useEffect(() => {
    if (customer && next !== home) window.location.replace(next);
  }, [customer, next, home]);

  if (!ready || (customer && next !== home)) return <p className="muted">{t("components_hb_accountview.019")}</p>;

  if (!user)
    return (
      <div className="form-card acct-card">
        <p style={{ marginTop: 0 }}>{t("components_hb_accountview.050")}</p>
        {t.rich("components_hb_accountview.046", {
          Link: (c) => (
            <Link className="btn btn-primary" href={t.href(`/sign-in/?next=${home}`)}>
              {c}
            </Link>
          ),
        })}
      </div>
    );

  // Signed in for the first time (e.g. with Google): ask for the remaining details.
  if (!customer) return <FinishSetup user={user} />;

  return (
    <div className="acct-grid">
      <section className="form-card acct-card" aria-labelledby="acct-details">
        <div className="acct-head">
          <h2 id="acct-details" className="acct-h">
            {t("components_hb_accountview.051")}
          </h2>
          {!editing && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>
              {t("components_hb_accountview.052")}
            </button>
          )}
        </div>
        {editing ? (
          <DetailsForm
            initial={customer}
            submitLabel={t("components_hb_accountview.053")}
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
            <dt>{t("components_hb_accountview.054")}</dt>
            <dd>{customer.full_name}</dd>
            <dt>{t("components_interestform.005")}</dt>
            <dd>{customer.email ?? user.email}</dd>
            <dt>WhatsApp</dt>
            <dd>{customer.phone || "—"}</dd>
            <dt>{t("components_hb_accountview.055")}</dt>
            <dd>{customer.country || "—"}</dd>
            <dt>{t("components_currency.002")}</dt>
            <dd>
              <CurrencyPicker id="currency-account" />{" "}
              {t.rich("components_hb_accountview.056", { span: (c) => <span className="muted" style={{ fontSize: "0.85rem" }}>{c}</span> })}
            </dd>
          </dl>
        )}
        <div className="fp-actions" style={{ justifyContent: "flex-start" }}>
          {t.rich("components_hb_accountview.057", {
            Link: (c) => (
              <Link className="btn btn-outline btn-sm" href={t.href("/family-and-places/")}>
                {c}
              </Link>
            ),
          })}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={async () => {
              await signOut();
              window.location.replace(t.href("/"));
            }}
          >
            {t("components_hb_accountview.058")}
          </button>
        </div>
      </section>

      <RequestsList customerId={customer.id} />
    </div>
  );
}
