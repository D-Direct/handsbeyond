"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { db } from "@/lib/supabase";
import { createCustomer, signOut, useAuth } from "@/lib/useAuth";
import { nextPath } from "@/lib/nextPath";
import { goToOtherAppIfNeeded } from "@/lib/otherApps";
import { useT } from "@/i18n/client";
import { lp, pageLang } from "@/i18n/config";
import type { Translator } from "@/i18n/format";

type Mode = "signin" | "signup";
/** What kind of account is being created. */
type Kind = "customer" | "agent";

/** Friendlier wording for the messages the sign-in service sends back. */
export function authMessage(e: { message?: string } | null | undefined, t: Translator) {
  const m = e?.message ?? "";
  if (/invalid login credentials/i.test(m)) return t("components_hb_signinform.001");
  if (/already registered|already been registered|already exists/i.test(m)) return t("components_hb_signinform.002");
  if (/password/i.test(m) && /(least|short|weak)/i.test(m)) return t("components_hb_signinform.003");
  if (/rate limit|too many/i.test(m)) return t("components_hb_signinform.004");
  return `${t("components_hb_signinform.005")} ${site.email}.`;
}

/**
 * Sign in with Google, then come back to `next` (a page on this site).
 * Google sends people to /account/ first: new Google users finish their details
 * there, then everyone carries on to `next`.
 */
export async function signInWithGoogle(next: string, asAgent = false) {
  const back = new URLSearchParams({ next });
  if (asAgent) back.set("as", "agent");
  const { error } = await db().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}${lp(pageLang(), "/account/")}?${back}` },
  });
  return error;
}

export function SignInForm() {
  const t = useT();
  const { ready, user } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [forgot, setForgot] = useState(false);
  const [kind, setKind] = useState<Kind>("customer");
  const signingOut = useRef(false);

  // ?mode=signup opens "Create account" first; ?type=agent picks the agent account.
  // ?signout=1 comes from "Sign out" in the agent or admin app: sign out here too.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      if (q.get("mode") === "signup") setMode("signup");
      if (q.get("type") === "agent") setKind("agent");
      if (q.get("signout") === "1") {
        signingOut.current = true;
        q.delete("signout");
        window.history.replaceState(null, "", `${window.location.pathname}${q.size ? `?${q}` : ""}`);
        signOut().finally(() => {
          signingOut.current = false;
        });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Already signed in: go on.
  useEffect(() => {
    if (!ready || !user || busy) return;
    if (signingOut.current || /[?&]signout=1/.test(window.location.search)) return;
    goToOtherAppIfNeeded().then((away) => {
      if (!away) window.location.replace(nextPath());
    });
  }, [ready, user, busy]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || "").trim();
    const password = String(f.get("password") || "");
    setErr("");
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await db().auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const full_name = String(f.get("name") || "").trim();
        const phone = String(f.get("phone") || "").trim();
        const agent = kind === "agent";
        const { data, error } = await db().auth.signUp({
          email,
          password,
          // "role: agent" makes the database set this login up as an agent.
          options: { data: agent ? { name: full_name, role: "agent" } : { name: full_name } },
        });
        if (error) throw error;
        if (!data.user || !data.session) {
          // Only happens if "Confirm email" is turned on in Supabase.
          setErr(t("components_hb_signinform.006"));
          setBusy(false);
          return;
        }
        if (agent) {
          // Starts as a new application; only the team can approve it.
          const { error: e3 } = await db().from("agents").insert({ profile_id: data.user.id, full_name, phone });
          if (e3) throw e3;
        } else {
          await createCustomer(data.user, {
            full_name,
            phone,
            country: String(f.get("country") || "").trim(),
          });
        }
      }
      if (await goToOtherAppIfNeeded(mode === "signup" ? "/join/profile/" : undefined)) return;
      window.location.replace(nextPath());
    } catch (e2) {
      setErr(authMessage(e2 as { message?: string }, t));
      setBusy(false);
    }
  }

  async function google() {
    setErr("");
    // A first-time Google user picks customer or agent on the next page; start on their choice here.
    const error = await signInWithGoogle(nextPath(), mode === "signup" && kind === "agent");
    if (error) setErr(authMessage(error, t));
  }

  const signup = mode === "signup";
  const agent = signup && kind === "agent";

  if (!signup && forgot)
    return (
      <div className="form-card acct-card">
        <ForgotPassword onClose={() => setForgot(false)} />
      </div>
    );

  return (
    <div className="form-card acct-card">
      <div className="acct-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={!signup} className={!signup ? "on" : ""} onClick={() => setMode("signin")}>
          {t("sign_in.001")}
        </button>
        <button type="button" role="tab" aria-selected={signup} className={signup ? "on" : ""} onClick={() => setMode("signup")}>
          {t("components_hb_signinform.007")}
        </button>
      </div>

      {signup && (
        <fieldset className="acct-kind">
          <legend>{t("components_hb_accountview.026")}</legend>
          <label className={kind === "customer" ? "on" : ""}>
            <input type="radio" name="kind" value="customer" checked={kind === "customer"} onChange={() => setKind("customer")} />
            {t.rich("components_hb_accountview.027")}
          </label>
          <label className={kind === "agent" ? "on" : ""}>
            <input type="radio" name="kind" value="agent" checked={kind === "agent"} onChange={() => setKind("agent")} />
            {t.rich("components_hb_accountview.028")}
          </label>
        </fieldset>
      )}

      {site.googleSignIn && (
        <>
          <button type="button" className="btn btn-outline acct-google" onClick={google}>
            {t.rich("components_hb_requestsignin.002", { span: (c) => <span aria-hidden="true" className="acct-g">{c}</span> })}
          </button>
          <p className="acct-or">{t.rich("components_hb_signinform.008", { span: (c) => <span>{c}</span> })}</p>
        </>
      )}

      <form onSubmit={onSubmit} className="form-grid acct-form" key={mode}>
        {signup && (
          <div className="field full">
            <label htmlFor="name">{t("components_hb_accountview.014")}</label>
            <input id="name" name="name" type="text" autoComplete="name" required placeholder={t("components_hb_agentapplyform.004")} />
          </div>
        )}
        <div className="field full">
          <label htmlFor="email">{t("components_hb_requestform.020")}</label>
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        </div>
        <div className="field full">
          <label htmlFor="password">{signup ? t("components_hb_signinform.009") : t("components_hb_signinform.010")}</label>
          <input id="password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : undefined} placeholder={signup ? t("components_hb_requestform.022") : ""} />
        </div>
        {signup && (
          <>
            <div className={agent ? "field full" : "field"}>
              <label htmlFor="phone">{t("components_hb_accountview.015")}</label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" required placeholder={agent ? "+94 77 123 4567" : "+94 / +65 / +44 / +971"} />
            </div>
            {!agent && (
              <div className="field">
                <label htmlFor="country">{t("components_hb_accountview.016")}</label>
                <input id="country" name="country" type="text" autoComplete="country-name" placeholder={t("components_hb_accountview.017")} />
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
          </>
        )}
        {err && (
          <p className="field full fp-err" role="alert">
            {err}
          </p>
        )}
        <div className="field full">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? t("components_hb_accountview.033") : agent ? t("components_hb_accountview.034") : signup ? t("components_hb_signinform.011") : t("sign_in.001")}
          </button>
        </div>
        {agent && (
          <p className="field full acct-small">
            {t("components_hb_accountview.036")}
          </p>
        )}
        {!signup && (
          <p className="field full acct-small">
            <button type="button" className="acct-link" onClick={() => setForgot(true)}>
              {t("components_hb_signinform.012")}
            </button>
          </p>
        )}
      </form>
    </div>
  );
}

/** "Forgot your password?": emails a link to /reset-password/. */
function ForgotPassword({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [state, setState] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  const [err, setErr] = useState("");

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("reset-email") || "").trim();
    setErr("");
    setState("busy");
    const { error } = await db().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}${lp(pageLang(), "/reset-password/")}` });
    if (!error) return setState("sent");
    if (/rate limit|too many/i.test(error.message)) {
      setErr(authMessage(error, t));
      return setState("idle");
    }
    setState("failed");
  }

  return (
    <form className="acct-forgot" onSubmit={send}>
      <h2 className="acct-h">{t("components_hb_signinform.013")}</h2>
      {state === "sent" ? (
        <p>{t("components_hb_signinform.014")}</p>
      ) : state === "failed" ? (
        <p className="fp-err" role="alert">
          {t.rich("components_hb_signinform.015", { a: (c) => <a href={`mailto:${site.email}`}>{c}</a> }, { email: site.email })}
        </p>
      ) : (
        <>
          <p className="acct-small">{t("components_hb_signinform.016")}</p>
          <div className="field">
            <label htmlFor="reset-email">{t("components_hb_requestform.020")}</label>
            <input id="reset-email" name="reset-email" type="email" autoComplete="email" required placeholder="you@example.com" />
          </div>
          {err && (
            <p className="fp-err" role="alert">
              {err}
            </p>
          )}
          <button className="btn btn-primary" type="submit" disabled={state === "busy"}>
            {state === "busy" ? t("components_interestform.018") : t("components_hb_signinform.017")}
          </button>
        </>
      )}
      <p className="acct-small">
        <button type="button" className="acct-link" onClick={onClose}>
          {t("components_hb_signinform.018")}
        </button>
      </p>
    </form>
  );
}
