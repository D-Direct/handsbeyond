"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { site } from "@/config/site";
import type { RequestPrefill } from "@/lib/hbEvents";
import { saveDrafts, useFamilyPlaces } from "@/lib/useFamilyPlaces";
import { createCustomer, signOut, useAuth } from "@/lib/useAuth";
import { db } from "@/lib/supabase";
import { minDate, saveRequest } from "@/lib/requests";
import { allGroups } from "@/data/services";
import { languageLabel, nearestAgentArea, relationshipLabel } from "@/data/familyPlaces";
import { authMessage } from "./SignInForm";
import { REQUEST_TASK_EVENT } from "./RequestSignIn";
import { PersonFields } from "./PersonFields";
import { PlaceFields } from "./PlaceFields";
import { useT } from "@/i18n/client";
import type { TextKey } from "@/i18n/format";

/**
 * Home page request form.
 *  - Customers: saves a booking request in the database (table `bookings`,
 *    status "requested"), for a saved person and place. Visitors who aren't
 *    signed in create their account here in the same step.
 *  - "Join as a local agent": saves to the `interest` table (no account).
 */

/** Options in "What do you need help with?" (task group slugs). */
const options: readonly (readonly [string, TextKey])[] = [
  ["look-after-family", "components_hb_requestform.001"],
  ["look-after-my-home", "components_hb_requestform.002"],
  ["manage-my-property", "components_hb_requestform.003"],
  ["run-an-errand", "components_hb_requestform.004"],
  ["handle-paperwork", "components_hb_requestform.005"],
  ["get-around", "components_hb_requestform.006"],
  ["something-else", "components_hb_requestform.007"],
  ["urgent-help", "components_hb_requestform.008"],
  ["agent", "components_hb_requestform.009"],
];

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


type Status = "idle" | "sending" | "done" | "error";

export function RequestForm() {
  const t = useT();
  const { ready, user, customer } = useAuth();
  const [status, setStatus] = useState<Status>("idle");
  const [errMsg, setErrMsg] = useState("");
  const [name, setName] = useState("");
  const [reference, setReference] = useState("");
  const [groupSlug, setGroupSlug] = useState<string>(options[0][0]);
  const [taskId, setTaskId] = useState<number | "">("");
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
  const task = groupTasks.find((x) => x.id === taskId) ?? groupTasks[0];
  // Visitors without an account only give the minimum; the team asks for who and where later.
  const pickWhoWhere = !!user;
  const needPerson = pickWhoWhere && !!task?.needsPerson;
  const needPlace = pickWhoWhere && !!task?.needsPlace;
  const taskSlug = isAgent ? "" : (task?.slug ?? "");

  // Tell the "Already have an account?" box which task to come back to.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(REQUEST_TASK_EVENT, { detail: taskSlug }));
  }, [taskSlug]);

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
          setErrMsg(authMessage(error, t));
          return setStatus("error");
        }
        if (!data.user || !data.session) {
          setErrMsg(t("components_hb_requestform.010"));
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
      // 3. The request itself.
      const ref = await saveRequest({
        customerId: c.id,
        userId: u.id,
        taskId: task.id,
        partyId,
        placeId,
        when: String(f.get("when")),
        notes: String(f.get("details") || "").trim() || null,
        urgent: groupSlug === "urgent-help",
      });
      setReference(ref);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="form-card" role="status">
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 400, margin: "0 0 8px" }}>{t("components_hb_agentapplyform.002")}{name ? `, ${name}` : ""}.</h3>
        <p className="muted" style={{ margin: 0 }}>
          {isAgent ? (
            t("components_hb_requestform.011")
          ) : (
            <>
              {t.rich("extra_requestform.001", { ref: (c) => (reference ? c : null) }, { reference })}{" "}
              <Link href={t.href("/account/")} style={{ color: "var(--green)", fontWeight: 700 }}>
                {t("components_hb_requestform.012")}
              </Link>
            </>
          )}
        </p>
      </div>
    );
  }

  const whenField = (
    <div className="field">
      <label htmlFor="when">{t("components_hb_requestform.013")}</label>
      <input id="when" name="when" type="datetime-local" min={minDate()} required />
    </div>
  );

  // Contact details are only asked for when we don't have them yet.
  const askContact = isAgent || !customer;
  const askAccount = !isAgent && !user;
  // A task picked on the page shows as a summary instead of the two drop-downs.
  const showTask = fixedTask && !!task && !isAgent;

  return (
    <form className="form-card" id="request-form" onSubmit={onSubmit}>
      <div className="form-grid">
        {askAccount && ready && (
          <p className="field full req-new">
            {t.rich("components_hb_requestform.014")}
          </p>
        )}
        {!isAgent && ready && customer && (
          <p className="field full fp-hint" style={{ margin: 0 }}>
            {t.rich("components_hb_requestform.015", {}, { full_name: customer.full_name })}{customer.email ?? user?.email}).{" "}
            <button type="button" className="acct-link" onClick={() => signOut()}>
              {t("components_hb_requestform.016")}
            </button>
          </p>
        )}
        {showTask && (
          <div className="field full req-task">
            {t.rich("components_hb_requestform.017", { span: (c) => <span className="req-task-label">{c}</span> })}
            <span className="req-task-name">
              <b>{task.name}</b> · {allGroups.find((g) => g.slug === groupSlug)?.name}
            </span>
            <button type="button" className="acct-link" onClick={() => setFixedTask(false)}>
              {t("components_hb_requestform.018")}
            </button>
          </div>
        )}
        {!isAgent && task?.comingSoon && (
          <p className="field full soon-note" style={{ margin: 0 }}>
            {t("components_hb_requestform.019", { name: task.name })}
          </p>
        )}
        {askContact && (
          <>
            <div className="field">
              <label htmlFor="name">{t("components_interestform.004")}</label>
              <input id="name" name="name" type="text" placeholder={t("components_hb_agentapplyform.004")} autoComplete="name" required />
            </div>
            <div className="field">
              <label htmlFor="country">{t("components_hb_accountview.016")}</label>
              <input id="country" name="country" type="text" placeholder={t("components_hb_accountview.017")} autoComplete="country-name" />
            </div>
            <div className="field">
              <label htmlFor="phone">{t("components_hb_accountview.015")}</label>
              <input id="phone" name="phone" type="tel" placeholder="+94 / +65 / +44 / +971" autoComplete="tel" required />
            </div>
            {/* New visitors: WhatsApp and date share a row, then email and password, so the button fits on screen. */}
            {!pickWhoWhere && !isAgent && whenField}
            {(isAgent || !user) && (
              <div className="field">
                <label htmlFor="email">{t("components_hb_requestform.020")}</label>
                <input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
              </div>
            )}
          </>
        )}
        {askAccount && (
          <div className="field">
            <label htmlFor="password">{t("components_hb_requestform.021")}</label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required placeholder={t("components_hb_requestform.022")} />
          </div>
        )}
        {!showTask && (
          <>
          <div className="field">
            <label htmlFor="category">{t("home_page.028")}</label>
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
                  {t(label)}
                </option>
              ))}
            </select>
          </div>
            {!isAgent && (
              <div className="field">
                <label htmlFor="task">{t("components_hb_requestform.023")}</label>
                <select id="task" name="task" value={task?.id ?? ""} onChange={(e) => setTaskId(Number(e.target.value))}>
                  {groupTasks.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        )}
        {!isAgent && (
          <>
            {pickWhoWhere && (
            <div className="field">
              <label htmlFor="for-whom">{t("components_hb_requestform.024")}{needPerson ? "" : ` ${t("components_hb_requestform.025")}`}</label>
              <select id="for-whom" value={forId} onChange={(e) => pickPerson(e.target.value)}>
                <option value="">{t("components_hb_requestform.026")}</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} ({relationshipLabel(p.relationship, t)})
                  </option>
                ))}
                <option value="new">{t("components_hb_requestform.027")}</option>
              </select>
              {person && (
                <small className="muted">
                  {person.phone} · {t(languageLabel[person.preferred_language])}
                </small>
              )}
            </div>
            )}
            {pickWhoWhere && whenField}
            {pickWhoWhere && forId === "new" && (
              <div className="field full fp-inline">
                <PersonFields
                  places={places}
                  saveLabel={t("components_hb_requestform.028")}
                  onCancel={() => setForId("")}
                  onSave={async (p) => {
                    const np = await addParty(p);
                    setForId(np.id);
                    if (np.place_ids.length) setAtId(np.place_ids[0]);
                  }}
                />
              </div>
            )}
            {pickWhoWhere && (
            <div className="field full">
              <label htmlFor="where">{t("components_hb_requestform.029")}{needPlace ? "" : ` ${t("components_hb_requestform.025")}`}</label>
              <select id="where" value={atId} onChange={(e) => setAtId(e.target.value)}>
                <option value="">{t("components_hb_requestform.030")}</option>
                {places.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}: {l.address_line}
                  </option>
                ))}
                <option value="new">{t("components_hb_requestform.031")}</option>
              </select>
              {place && <small className="muted">{t("components_hb_requestform.032", { area: nearestAgentArea(place, t) })}</small>}
            </div>
            )}
            {pickWhoWhere && atId === "new" && (
              <div className="field full fp-inline">
                <PlaceFields
                  others={places}
                  saveLabel={t("components_hb_requestform.033")}
                  onCancel={() => setAtId("")}
                  onSave={async (p) => setAtId((await addPlace(p)).id)}
                />
              </div>
            )}
            {pickErr && ((needPerson && !person) || (needPlace && !place)) && (
              <p className="field full fp-err" role="alert">
                {t("components_hb_requestform.034")} {needPerson && !person ? t("components_hb_requestform.035") : ""}
                {needPerson && !person && needPlace && !place ? t("extra_requestform.002") : ""}
                {needPlace && !place ? t("components_hb_requestform.036") : ""}.
              </p>
            )}
            {customer && (
              <p className="field full fp-hint" style={{ marginTop: -6 }}>
                {t.rich("components_hb_requestform.037", {
                  Link: (c) => (
                    <Link href={t.href("/family-and-places/")} style={{ color: "var(--green)", fontWeight: 700 }}>
                      {c}
                    </Link>
                  ),
                })}
              </p>
            )}
          </>
        )}
        <div className="field full">
          <label htmlFor="details">{isAgent ? t("components_hb_agentapplyform.008") : t("components_hb_requestform.038")}</label>
          <textarea
            id="details"
            name="details"
            ref={details}
            rows={isAgent || pickWhoWhere ? 4 : 3}
            placeholder={
              isAgent || pickWhoWhere
                ? t("components_hb_requestform.039")
                : t("components_hb_requestform.040")
            }
          />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: "none" }} />
        <div className="field full">
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontWeight: 400, fontSize: "0.85rem", color: "var(--muted)" }}>
            <input type="checkbox" name="consent" required style={{ marginTop: 3, width: 16, height: 16, accentColor: "var(--green)" }} />
            {t.rich(
              "components_hb_requestform.041",
              {
                span: (c) => <span>{c}</span>,
                Link: (c) => (
                  <Link href={t.href("/privacy/")} style={{ color: "var(--green)", textDecoration: "underline" }}>
                    {c}
                  </Link>
                ),
              },
              { siteName: site.name },
            )}
          </label>
        </div>
        <div className="field full">
          <button className="btn btn-primary" type="submit" disabled={status === "sending"}>
            {status === "sending" ? t("components_interestform.018") : t("components_hb_requestform.043")}
          </button>
          {t.rich("components_hb_requestform.042", {
            small: (c) => (
              <small className="muted" style={{ textAlign: "center", marginTop: 4 }}>
                {c}
              </small>
            ),
          })}
          {status === "error" && (
            <p role="alert" style={{ color: "var(--urgent)", fontSize: "0.88rem", margin: "6px 0 0", textAlign: "center" }}>
              {errMsg || (
                <>
                  {t.rich(
                    "components_interestform.020",
                    { a: (c) => <a href={`mailto:${site.email}`} style={{ textDecoration: "underline" }}>{c}</a> },
                    { email: site.email },
                  )}
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
