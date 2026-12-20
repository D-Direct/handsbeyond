"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { useAuth } from "@/lib/useAuth";
import { authMessage, signInWithGoogle } from "./SignInForm";
import { useT } from "@/i18n/client";

/** Sent by the request form whenever its task changes, so sign-in can come back to it. */
export const REQUEST_TASK_EVENT = "hb:request-task";

/**
 * "Already have an account?" box beside the home request form (signed-out
 * visitors only). Signing in, by email or Google, comes back to the form with
 * the same task picked.
 */
export function RequestSignIn() {
  const t = useT();
  const { ready, user } = useAuth();
  const [taskSlug, setTaskSlug] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const onTask = (e: Event) => setTaskSlug((e as CustomEvent<string>).detail || "");
    window.addEventListener(REQUEST_TASK_EVENT, onTask);
    return () => window.removeEventListener(REQUEST_TASK_EVENT, onTask);
  }, []);

  if (!ready || user) return null;

  const back = t.href(taskSlug ? `/?task=${encodeURIComponent(taskSlug)}#request` : "/#request");

  return (
    <div className="req-side-box">
      {t.rich("components_hb_requestsignin.001", { span: (c) => <span className="muted">{c}</span> })}
      <div className="req-signin-btns">
        {t.rich("components_hb_jobview.065", {
          Link: (c) => (
            <Link className="btn btn-outline btn-sm" href={t.href(`/sign-in/?next=${encodeURIComponent(back)}`)}>
              {c}
            </Link>
          ),
        })}
        {site.googleSignIn && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={async () => {
              setErr("");
              const error = await signInWithGoogle(back);
              if (error) setErr(authMessage(error, t));
            }}
          >
            {t.rich("components_hb_requestsignin.002", { span: (c) => <span aria-hidden="true" className="acct-g">{c}</span> })}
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
