"use client";

import { useEffect, useRef, useState } from "react";
import { allTasks } from "@/data/services";
import { site } from "@/config/site";

/**
 * "Register interest" / waitlist form.
 * Saves to the Supabase table `interest` (see supabase/interest.sql) when
 * NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.
 * The anon key is safe to be public: the database only allows adding rows,
 * never reading them.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type Status = "idle" | "sending" | "done" | "error";

const field =
  "mt-1.5 block w-full rounded-lg border font-normal border-line bg-white px-3 py-2.5 text-base outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/20";
const label = "block text-sm font-semibold";

export function InterestForm({ role = "customer" }: { role?: "customer" | "agent" }) {
  const [status, setStatus] = useState<Status>("idle");
  const taskRef = useRef<HTMLSelectElement>(null);
  const tasks = allTasks();

  // Pre-select the task if the visitor came from a task page (?task=...).
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("task");
    if (t && taskRef.current) taskRef.current.value = t;
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("website")) return setStatus("done"); // spam trap
    const row = {
      role,
      name: String(f.get("name") || "").trim(),
      email: String(f.get("email") || "").trim(),
      phone: String(f.get("phone") || "").trim() || null,
      country: String(f.get("country") || "").trim() || null,
      area: String(f.get("area") || "").trim() || null,
      task: String(f.get("task") || "") || null,
      message: String(f.get("message") || "").trim() || null,
      consent: f.get("consent") === "on",
      source_page: window.location.pathname,
    };
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.warn("Interest form: Supabase is not configured yet.", row);
      return setStatus("error");
    }
    setStatus("sending");
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/interest`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(row),
      });
      setStatus(res.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div role="status" className="rounded-2xl border-2 border-leaf bg-mint p-6">
        <h2 className="text-xl font-bold">Thank you, you&apos;re on the list.</h2>
        <p className="mt-2 text-muted">
          {role === "agent"
            ? "We'll be in touch about the next agent workshop in your area."
            : "We'll let you know as soon as booking opens in your area."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2 sm:p-7">
      <label className={label}>
        Your name
        <input name="name" required autoComplete="name" className={field} />
      </label>
      <label className={label}>
        Email
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <label className={label}>
        Phone or WhatsApp <span className="font-normal text-muted">(optional)</span>
        <input name="phone" type="tel" autoComplete="tel" className={field} />
      </label>
      {role === "customer" ? (
        <label className={label}>
          Where do you live?
          <input name="country" placeholder="e.g. United Kingdom" autoComplete="country-name" className={field} />
        </label>
      ) : (
        <label className={label}>
          Your town or area
          <input name="area" required placeholder="e.g. Kandy" className={field} />
        </label>
      )}
      {role === "customer" && (
        <>
          <label className={label}>
            Where in Sri Lanka do you need help?
            <input name="area" placeholder="e.g. Colombo 07" className={field} />
          </label>
          <label className={label}>
            What would you book first?
            <select name="task" ref={taskRef} defaultValue="" className={field}>
              <option value="">Not sure yet</option>
              {tasks.map(({ group, task: t }) => (
                <option key={t.slug} value={t.slug}>
                  {t.name} ({group.name})
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label className={`${label} sm:col-span-2`}>
        {role === "agent" ? "Tell us about yourself and the work you'd like to do" : "Anything else? (optional)"}
        <textarea name="message" rows={3} required={role === "agent"} className={field} />
      </label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="consent" required className="mt-1 size-4 accent-[#1b4332]" />
        <span>
          I agree that {site.name} may contact me about this and store these details as described in the{" "}
          <a href="/privacy/" className="text-leaf underline">privacy notice</a>.
        </span>
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={status === "sending"}
          className="min-h-12 w-full rounded-lg bg-pine px-6 font-semibold text-white transition hover:bg-leaf disabled:opacity-60 sm:w-auto"
        >
          {status === "sending" ? "Sending…" : role === "agent" ? "Apply to join" : "Register interest"}
        </button>
        {status === "error" && (
          <p role="alert" className="mt-3 text-sm text-ember">
            Sorry, that didn&apos;t go through. Please try again, or email us at{" "}
            <a className="underline" href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
        )}
      </div>
    </form>
  );
}
