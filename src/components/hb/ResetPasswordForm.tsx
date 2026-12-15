"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { goToOtherAppIfNeeded } from "@/lib/otherApps";
import { authMessage } from "./SignInForm";

/**
 * Page the "reset your password" email links to. Two kinds of link work:
 *  - ?token_hash=…&type=recovery (works on any device; needs the Supabase
 *    "Reset password" email template described in README.md), or
 *  - ?code=… (Supabase's default link; only works in the browser where the
 *    reset was asked for).
 * Either way the visitor is signed in, then chooses a new password.
 */
export function ResetPasswordForm() {
  const [state, setState] = useState<"checking" | "ready" | "bad" | "busy" | "done">("checking");
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const q = new URLSearchParams(window.location.search);
      const tokenHash = q.get("token_hash");
      if (tokenHash && q.get("type") === "recovery") {
        const { error } = await db().auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
        window.history.replaceState(null, "", window.location.pathname);
        return setState(error ? "bad" : "ready");
      }
      // ?code=… is exchanged for a session by the database client itself.
      const { data } = await db().auth.getSession();
      setState(data.session ? "ready" : "bad");
    })();
  }, []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") || "");
    if (password !== String(f.get("password2") || "")) return setErr("The two passwords don't match.");
    setErr("");
    setState("busy");
    const { error } = await db().auth.updateUser({ password });
    if (error) {
      setErr(/different from the old/i.test(error.message) ? "Please choose a password you haven't used here before." : authMessage(error));
      return setState("ready");
    }
    setState("done");
    if (!(await goToOtherAppIfNeeded())) window.location.replace("/account/");
  }

  if (state === "checking") return <div className="form-card acct-card"><p className="muted">Checking your link…</p></div>;
  if (state === "bad")
    return (
      <div className="form-card acct-card acct-forgot">
        <p>This reset link has expired or was already used. Each link works once and expires after a while.</p>
        <Link className="btn btn-primary" href="/sign-in/">
          Ask for a new link
        </Link>
      </div>
    );

  return (
    <form className="form-card acct-card form-grid acct-form" onSubmit={save}>
      <div className="field full">
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" />
      </div>
      <div className="field full">
        <label htmlFor="password2">Type it again</label>
        <input id="password2" name="password2" type="password" autoComplete="new-password" required minLength={8} />
      </div>
      {err && (
        <p className="field full fp-err" role="alert">
          {err}
        </p>
      )}
      <div className="field full">
        <button className="btn btn-primary" type="submit" disabled={state !== "ready"}>
          {state === "done" ? "Saved. Taking you to your account…" : state === "busy" ? "Saving…" : "Save new password"}
        </button>
      </div>
    </form>
  );
}
