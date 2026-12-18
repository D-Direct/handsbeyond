"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "@/lib/supabase";

/**
 * The customer's chat for one job, with their agent and the Hands Beyond team.
 * Messages from the agent or team also go to the customer on WhatsApp when
 * they have agreed to that. Database: supabase/whatsapp.sql (job_messages,
 * send_job_message).
 */

type Message = { id: number; sender: "customer" | "agent" | "staff"; body: string; via: string; created_at: string };

const who = { customer: "You", agent: "Your agent", staff: "Hands Beyond team" } as const;
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Colombo" });

export function JobChat({ bookingId, open }: { bookingId: string; open: boolean }) {
  const [list, setList] = useState<Message[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const { data } = await db().from("job_messages").select("id, sender, body, via, created_at").eq("booking_id", bookingId).order("created_at");
    setList((data as Message[]) ?? []);
  }, [bookingId]);

  // Load now, then check for new messages every 20 seconds while the page is open.
  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const i = window.setInterval(load, 20000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(i);
    };
  }, [load]);

  useEffect(() => end.current?.scrollIntoView({ block: "nearest" }), [list?.length]);

  const send = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setErr("");
    const { error } = await db().rpc("send_job_message", { p_booking: bookingId, p_body: text });
    setBusy(false);
    if (error) {
      setErr(/no longer open|too long|type a message/i.test(error.message) ? error.message : "Sorry, your message didn't send. Please try again.");
      return;
    }
    setText("");
    await load();
  };

  return (
    <section className="form-card acct-card job-card">
      <h2 className="acct-h">Messages</h2>
      {list === null ? (
        <p className="fp-sub">Loading…</p>
      ) : list.length === 0 ? (
        <p className="fp-sub">Questions about this request? Write to your agent and our team here.</p>
      ) : (
        <ul className="job-chat" aria-live="polite">
          {list.map((m) => (
            <li key={m.id} className={m.sender === "customer" ? "me" : ""}>
              <span className="job-chat-who">
                {who[m.sender]} · {when(m.created_at)}
                {m.via === "whatsapp" ? " · WhatsApp" : ""}
              </span>
              <span className="job-chat-body">{m.body}</span>
            </li>
          ))}
        </ul>
      )}
      <div ref={end} />
      {open && (
        <>
          <textarea rows={2} value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder="Write a message" aria-label="Message" />
          {err && <p className="fp-err" role="alert">{err}</p>}
          <div className="job-actions">
            <button type="button" className="btn btn-primary btn-sm" disabled={busy || !text.trim()} onClick={send}>
              {busy ? "Sending…" : "Send"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
