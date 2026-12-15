"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText, isConfigured } from "@/lib/supabase";
import { useSession } from "@/lib/session";
import { Button, Card, Field, Notice } from "@/components/ui";

/** Email + password only. There is no sign-up here: admins are made in the database. */
export default function Login() {
  const { session } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (session) router.replace("/jobs/");
  }, [session, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (error) setErr(/invalid login/i.test(error.message) ? "Wrong email or password." : errorText(error));
  }

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-5 p-6 pt-20">
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element -- static site: SVG logo */}
        <img src="/brand/hands-beyond-logo.svg" alt="Hands Beyond – trusted local help" width={1200} height={270} className="-ml-3 h-14 w-auto" />
        <h1 className="font-serif text-4xl text-forest">Admin</h1>
        <p className="mt-1 text-sm text-muted">For the Hands Beyond team only.</p>
      </div>
      {!isConfigured ? (
        <Notice kind="warn">The admin site is not connected to the database yet (Supabase settings missing).</Notice>
      ) : (
        <form onSubmit={submit}>
          <Card className="flex flex-col gap-3">
            <Field id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <Field id="password" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            {err && <Notice kind="error">{err}</Notice>}
            <Button type="submit" busy={busy} className="min-h-11">Sign in</Button>
            <p className="text-xs text-muted">Use the same email and password as your handsbeyond.com account. Signing in on handsbeyond.com also brings you here. Only logins with the admin role can see anything here.</p>
          </Card>
        </form>
      )}
    </main>
  );
}
