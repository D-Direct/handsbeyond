"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { db } from "@/lib/supabase";
import { createCustomer, signOut, useAuth } from "@/lib/useAuth";
import { nextPath } from "@/lib/nextPath";
import { goToOtherAppIfNeeded } from "@/lib/otherApps";

type Mode = "signin" | "signup";
/** What kind of account is being created. */
type Kind = "customer" | "agent";

/** Friendlier wording for the messages the sign-in service sends back. */
export function authMessage(e: { message?: string } | null | undefined) {
  const m = e?.message ?? "";
  if (/invalid login credentials/i.test(m)) return "That email and password don't match. Please try again.";
  if (/already registered|already been registered|already exists/i.test(m)) return "There's already an account with this email. Please sign in instead.";
  if (/password/i.test(m) && /(least|short|weak)/i.test(m)) return "Please choose a longer password (at least 8 characters).";
  if (/rate limit|too many/i.test(m)) return "Too many attempts. Please wait a minute and try again.";
  return "Sorry, something went wrong. Please try again, or email us at " + site.email + ".";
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
    options: { redirectTo: `${window.location.origin}/account/?${back}` },
  });
  return error;
}

export function SignInForm() {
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
    const t = window.setTimeout(() => {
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
    return () => window.clearTimeout(t);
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
          setErr("Please check your email and click the link to confirm your address, then sign in.");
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
      setErr(authMessage(e2 as { message?: string }));
      setBusy(false);
    }
  }

  async function google() {
    setErr("");
    // A first-time Google user picks customer or agent on the next page; start on their choice here.
    const error = await signInWithGoogle(nextPath(), mode === "signup" && kind === "agent");
    if (error) setErr(authMessage(error));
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
          Sign in
        </button>
        <button type="button" role="tab" aria-selected={signup} className={signup ? "on" : ""} onClick={() => setMode("signup")}>
          Create account
        </button>
      </div>

      {signup && (
        <fieldset className="acct-kind">
          <legend>What would you like to do?</legend>
          <label className={kind === "customer" ? "on" : ""}>
            <input type="radio" name="kind" value="customer" checked={kind === "customer"} onChange={() => setKind("customer")} />
            <strong>I need help</strong>
            <span>Book visits, errands and help at home in Sri Lanka, for yourself, your family or your property.</span>
          </label>
          <label className={kind === "agent" ? "on" : ""}>
            <input type="radio" name="kind" value="agent" checked={kind === "agent"} onChange={() => setKind("agent")} />
            <strong>I want to work as an agent</strong>
            <span>Earn by helping families in your area. We check and approve every agent.</span>
          </label>
        </fieldset>
      )}

      {site.googleSignIn && (
        <>
          <button type="button" className="btn btn-outline acct-google" onClick={google}>
            <span aria-hidden="true" className="acct-g">G</span> Continue with Google
          </button>
          <p className="acct-or">
            <span>or with your email</span>
          </p>
        </>
      )}

      <form onSubmit={onSubmit} className="form-grid acct-form" key={mode}>
        {signup && (
          <div className="field full">
            <label htmlFor="name">Your full name</label>
            <input id="name" name="name" type="text" autoComplete="name" required placeholder="e.g., Kasun Perera" />
          </div>
        )}
        <div className="field full">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        </div>
        <div className="field full">
          <label htmlFor="password">{signup ? "Choose a password" : "Password"}</label>
          <input id="password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : undefined} placeholder={signup ? "At least 8 characters" : ""} />
        </div>
        {signup && (
          <>
            <div className={agent ? "field full" : "field"}>
              <label htmlFor="phone">WhatsApp number</label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" required placeholder={agent ? "e.g., +94 77 123 4567" : "+94 / +65 / +44 / +971"} />
            </div>
            {!agent && (
              <div className="field">
                <label htmlFor="country">Country you live in</label>
                <input id="country" name="country" type="text" autoComplete="country-name" placeholder="e.g., Sri Lanka, Singapore, UK" />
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
          </>
        )}
        {err && (
          <p className="field full fp-err" role="alert">
            {err}
          </p>
        )}
        <div className="field full">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Please wait…" : agent ? "Create my agent account" : signup ? "Create my account" : "Sign in"}
          </button>
        </div>
        {agent && (
          <p className="field full acct-small">
            Next, you&apos;ll add your details in the agent app. Your account shows as &ldquo;Pending approval&rdquo; until our team has checked them.
          </p>
        )}
        {!signup && (
          <p className="field full acct-small">
            <button type="button" className="acct-link" onClick={() => setForgot(true)}>
              Forgot your password?
            </button>
          </p>
        )}
      </form>
    </div>
  );
}

/** "Forgot your password?": emails a link to /reset-password/. */
function ForgotPassword({ onClose }: { onClose: () => void }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  const [err, setErr] = useState("");

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("reset-email") || "").trim();
    setErr("");
    setState("busy");
    const { error } = await db().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password/` });
    if (!error) return setState("sent");
    if (/rate limit|too many/i.test(error.message)) {
      setErr(authMessage(error));
      return setState("idle");
    }
    setState("failed");
  }

  return (
    <form className="acct-forgot" onSubmit={send}>
      <h2 className="acct-h">Reset your password</h2>
      {state === "sent" ? (
        <p>
          If there&apos;s an account with that email, we&apos;ve sent a link to choose a new password. It can take a few minutes; check your spam folder too.
        </p>
      ) : state === "failed" ? (
        <p className="fp-err" role="alert">
          Sorry, we couldn&apos;t send the email just now. Email us at <a href={`mailto:${site.email}`}>{site.email}</a> from the address you signed up with and we&apos;ll help you reset it.
        </p>
      ) : (
        <>
          <p className="acct-small">Enter the email you signed up with and we&apos;ll send you a link to choose a new password.</p>
          <div className="field">
            <label htmlFor="reset-email">Email address</label>
            <input id="reset-email" name="reset-email" type="email" autoComplete="email" required placeholder="you@example.com" />
          </div>
          {err && (
            <p className="fp-err" role="alert">
              {err}
            </p>
          )}
          <button className="btn btn-primary" type="submit" disabled={state === "busy"}>
            {state === "busy" ? "Sending…" : "Email me a reset link"}
          </button>
        </>
      )}
      <p className="acct-small">
        <button type="button" className="acct-link" onClick={onClose}>
          Back to sign in
        </button>
      </p>
    </form>
  );
}
