"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { useAuth } from "@/lib/useAuth";
import { authMessage, signInWithGoogle } from "./SignInForm";

/** Sent by the request form whenever its task changes, so sign-in can come back to it. */
export const REQUEST_TASK_EVENT = "hb:request-task";

/**
 * "Already have an account?" box beside the home request form (signed-out
 * visitors only). Signing in, by email or Google, comes back to the form with
 * the same task picked.
 */
export function RequestSignIn() {
  const { ready, user } = useAuth();
  const [taskSlug, setTaskSlug] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const onTask = (e: Event) => setTaskSlug((e as CustomEvent<string>).detail || "");
    window.addEventListener(REQUEST_TASK_EVENT, onTask);
    return () => window.removeEventListener(REQUEST_TASK_EVENT, onTask);
  }, []);

  if (!ready || user) return null;

  const back = taskSlug ? `/?task=${encodeURIComponent(taskSlug)}#request` : "/#request";

  return (
    <div className="req-side-box">
      <strong>Already have an account?</strong>
      <span className="muted">Sign in and we&apos;ll fill in your details.</span>
      <div className="req-signin-btns">
        <Link className="btn btn-outline btn-sm" href={`/sign-in/?next=${encodeURIComponent(back)}`}>
          Sign in
        </Link>
        {site.googleSignIn && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={async () => {
              setErr("");
              const error = await signInWithGoogle(back);
              if (error) setErr(authMessage(error));
            }}
          >
            <span aria-hidden="true" className="acct-g">G</span> Continue with Google
          </button>
        )}
      </div>
      {err && (
        <p className="fp-err" role="alert">
          {err}
        </p>
      )}
    </div>
  );
}
