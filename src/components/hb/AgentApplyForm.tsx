"use client";

import { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";

/**
 * Short "become an agent" form for the recruitment campaign (/apply/),
 * opened from Facebook / Instagram ads and QR codes on flyers.
 * Saves to the `interest` table with role "agent" (no account needed);
 * the team sees the entries in the admin app, Agents tab.
 * Add ?src=flyer (or fb, ig ...) to the link to see where people came from.
 */

type Status = "idle" | "sending" | "done" | "error";

export function AgentApplyForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [name, setName] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("website")) return setStatus("done"); // spam trap
    const who = String(f.get("name") || "").trim();
    const src = new URLSearchParams(window.location.search).get("src");
    setName(who);
    setStatus("sending");
    try {
      const { error } = await db()
        .from("interest")
        .insert({
          role: "agent",
          name: who,
          phone: String(f.get("phone") || "").trim(),
          email: String(f.get("email") || "").trim() || null,
          country: "Sri Lanka",
          area: String(f.get("area") || "").trim(),
          message: String(f.get("about") || "").trim() || null,
          consent: f.get("consent") === "on",
          source_page: (window.location.pathname + (src ? `?src=${src}` : "")).slice(0, 200),
        });
      setStatus(error ? "error" : "done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="form-card" role="status">
        <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 400, margin: "0 0 8px" }}>
          Thank you{name ? `, ${name}` : ""}.
        </h2>
        <p className="muted" style={{ margin: 0 }}>
          We&apos;ve received your details. Our team will contact you on WhatsApp about joining Hands Beyond as an agent.
        </p>
      </div>
    );
  }

  return (
    <form className="form-card apply-form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="ap-name">Your name</label>
        <input id="ap-name" name="name" required maxLength={200} autoComplete="name" placeholder="e.g., Kasun Perera" />
      </div>
      <div className="field">
        <label htmlFor="ap-phone">WhatsApp number</label>
        <input id="ap-phone" name="phone" type="tel" required maxLength={50} autoComplete="tel" inputMode="tel" placeholder="07X XXX XXXX" />
      </div>
      <div className="field">
        <label htmlFor="ap-area">Your town or area</label>
        <input id="ap-area" name="area" required maxLength={200} placeholder="e.g., Kandy, Galle, Negombo" />
      </div>
      <div className="field">
        <label htmlFor="ap-email">Email (optional)</label>
        <input id="ap-email" name="email" type="email" maxLength={320} autoComplete="email" placeholder="you@example.com" />
      </div>
      <div className="field">
        <label htmlFor="ap-about">Tell us about yourself (optional)</label>
        <textarea id="ap-about" name="about" rows={3} maxLength={4000} placeholder="Your work experience, languages you speak, if you have a bike or car…" />
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: "none" }} />
      <label className="apply-consent">
        <input type="checkbox" name="consent" required />
        <span>
          I agree that Hands Beyond may contact me and store these details as described in the{" "}
          <Link href="/privacy/">privacy notice</Link>.
        </span>
      </label>
      {status === "error" && (
        <p className="fp-err" role="alert" style={{ margin: 0 }}>
          Sorry, that didn&apos;t send. Please check your details and try again.
        </p>
      )}
      <button className="btn btn-primary" type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Register my interest"}
      </button>
    </form>
  );
}
