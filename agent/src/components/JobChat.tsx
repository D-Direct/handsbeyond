"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, errorText } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";
import { when } from "@/lib/format";
import { Button, Card } from "@/components/ui";

/**
 * Chat with the customer and the Hands Beyond team about one job. The agent
 * never sees the customer's phone number: the customer gets these messages
 * on the job page and, if they agreed, on WhatsApp from the Hands Beyond
 * number. Database: supabase/whatsapp.sql.
 */

type Message = { id: number; sender: "customer" | "agent" | "staff"; body: string; via: string; created_at: string };

export function JobChat({ bookingId }: { bookingId: string }) {
  const { t, lang } = useLang();
  const [list, setList] = useState<Message[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase.from("job_messages").select("id, sender, body, via, created_at").eq("booking_id", bookingId).order("created_at");
    setList((data as Message[]) ?? []);
  }, [bookingId]);

  // Load now, then check for new messages every 20 seconds.
  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const i = window.setInterval(load, 20000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(i);
    };
  }, [load]);

  const send = async () => {
    setBusy(true);
    setErr("");
    const { error } = await supabase.rpc("send_job_message", { p_booking: bookingId, p_body: text });
    setBusy(false);
    if (error) return setErr(errorText(error));
    setText("");
    await load();
  };

  const who = { customer: t("chatCustomer"), agent: t("chatYou"), staff: t("chatTeam") };

  return (
    <Card className="flex flex-col gap-2.5">
      <h2 className="text-[15px] font-bold">{t("chatTitle")}</h2>
      {list !== null && list.length === 0 && <p className="text-sm text-muted">{t("chatEmpty")}</p>}
      {list && list.length > 0 && (
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto" aria-live="polite">
          {list.map((m) => (
            <li key={m.id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.sender === "agent" ? "self-end bg-pine text-white" : "self-start border border-line bg-paper"}`}>
              <div className="text-xs opacity-75">{who[m.sender]} · {when(m.created_at, lang)}</div>
              <div className="whitespace-pre-wrap break-words">{m.body}</div>
            </li>
          ))}
        </ul>
      )}
      <textarea value={text} maxLength={2000} rows={2} onChange={(e) => setText(e.target.value)} placeholder={t("chatPlaceholder")} aria-label={t("chatPlaceholder")}
        className="w-full resize-none rounded-2xl border border-edge bg-white px-3.5 py-3 text-base" />
      {err && <p className="text-sm text-ember" role="alert">{err}</p>}
      <Button kind="secondary" busy={busy} disabled={!text.trim()} onClick={send}>{t("chatSend")}</Button>
    </Card>
  );
}
