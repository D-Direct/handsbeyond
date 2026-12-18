"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/supabase";

/**
 * The customer's "send me updates on WhatsApp" choice (customers.whatsapp_opt_in,
 * supabase/whatsapp.sql). WhatsApp's rules say we may only message people who
 * agreed to it. Hidden if the database doesn't have the setting yet.
 */
export function WhatsAppOptIn({ customerId, phone }: { customerId: string; phone: string | null }) {
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    db()
      .from("customers")
      .select("whatsapp_opt_in")
      .eq("id", customerId)
      .maybeSingle()
      .then(({ data, error }) => live && !error && data && setOn(!!data.whatsapp_opt_in));
    return () => {
      live = false;
    };
  }, [customerId]);

  if (on === null) return null;

  const change = async (next: boolean) => {
    setBusy(true);
    setErr("");
    const { error } = await db().from("customers").update({ whatsapp_opt_in: next }).eq("id", customerId);
    setBusy(false);
    if (error) setErr("Sorry, that didn't save. Please try again.");
    else setOn(next);
  };

  return (
    <div className="wa-optin">
      <label>
        <input type="checkbox" checked={on} disabled={busy || !phone} onChange={(e) => change(e.target.checked)} />
        <span>
          Send me job updates and messages from my agent on WhatsApp
          {phone ? ` (${phone})` : ""}. You can turn this off at any time.
        </span>
      </label>
      {!phone && <p className="fp-sub">Add your WhatsApp number above to turn this on.</p>}
      {err && <p className="fp-err" role="alert">{err}</p>}
    </div>
  );
}
