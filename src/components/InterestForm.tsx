"use client";

import { useEffect, useRef, useState } from "react";
import { allTasks } from "@/data/services";
import { site } from "@/config/site";
import { db } from "@/lib/supabase";
import { useT } from "@/i18n/client";

/**
 * "Register interest" / waitlist form.
 * Saves to the database table `interest` (see supabase/interest.sql).
 * Website visitors can only add rows there, never read them.
 */

type Status = "idle" | "sending" | "done" | "error";

const field =
  "mt-1.5 block w-full rounded-lg border font-normal border-line bg-white px-3 py-2.5 text-base outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/20";
const label = "block text-sm font-semibold";

export function InterestForm({ role = "customer" }: { role?: "customer" | "agent" }) {
  const t = useT();
  const [status, setStatus] = useState<Status>("idle");
  const taskRef = useRef<HTMLSelectElement>(null);
  const tasks = allTasks();

  // Pre-select the task if the visitor came from a task page (?task=...).
  useEffect(() => {
    const picked = new URLSearchParams(window.location.search).get("task");
    if (picked && taskRef.current) taskRef.current.value = picked;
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
    setStatus("sending");
    try {
      const { error } = await db().from("interest").insert(row);
      setStatus(error ? "error" : "done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div role="status" className="rounded-2xl border-2 border-leaf bg-mint p-6">
        <h2 className="text-xl font-bold">{t("components_interestform.001")}</h2>
        <p className="mt-2 text-muted">
          {role === "agent"
            ? t("components_interestform.002")
            : t("components_interestform.003")}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2 sm:p-7">
      <label className={label}>
        {t("components_interestform.004")}
        <input name="name" required autoComplete="name" className={field} />
      </label>
      <label className={label}>
        {t("components_interestform.005")}
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <label className={label}>
        {t.rich("components_interestform.006", { span: (c) => <span className="font-normal text-muted">{c}</span> })}
        <input name="phone" type="tel" autoComplete="tel" className={field} />
      </label>
      {role === "customer" ? (
        <label className={label}>
          {t("components_interestform.007")}
          <input name="country" placeholder={t("components_interestform.008")} autoComplete="country-name" className={field} />
        </label>
      ) : (
        <label className={label}>
          {t("components_interestform.009")}
          <input name="area" required placeholder={t("components_interestform.010")} className={field} />
        </label>
      )}
      {role === "customer" && (
        <>
          <label className={label}>
            {t("components_interestform.011")}
            <input name="area" placeholder={t("components_interestform.012")} className={field} />
          </label>
          <label className={label}>
            {t("components_interestform.013")}
            <select name="task" ref={taskRef} defaultValue="" className={field}>
              <option value="">{t("components_interestform.014")}</option>
              {tasks.map(({ group, task }) => (
                <option key={task.slug} value={task.slug}>
                  {task.name} ({group.name})
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label className={`${label} sm:col-span-2`}>
        {role === "agent" ? t("components_interestform.015") : t("components_interestform.016")}
        <textarea name="message" rows={3} required={role === "agent"} className={field} />
      </label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="consent" required className="mt-1 size-4 accent-[#1b4332]" />
        {t.rich(
          "components_interestform.017",
          {
            span: (c) => <span>{c}</span>,
            a: (c) => (
              <a href={t.href("/privacy/")} className="text-leaf underline">
                {c}
              </a>
            ),
          },
          { siteName: site.name },
        )}
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={status === "sending"}
          className="min-h-12 w-full rounded-lg bg-pine px-6 font-semibold text-white transition hover:bg-leaf disabled:opacity-60 sm:w-auto"
        >
          {status === "sending" ? t("components_interestform.018") : role === "agent" ? t("components_interestform.019") : t("register_interest.003")}
        </button>
        {status === "error" && (
          <p role="alert" className="mt-3 text-sm text-ember">
            {t.rich(
              "components_interestform.020",
              {
                a: (c) => (
                  <a className="underline" href={`mailto:${site.email}`}>
                    {c}
                  </a>
                ),
              },
              { email: site.email },
            )}
          </p>
        )}
      </div>
    </form>
  );
}
