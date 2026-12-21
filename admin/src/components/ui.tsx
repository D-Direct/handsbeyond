"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { isConfigured } from "@/lib/supabase";
import { countOpenAlerts } from "@/lib/data";

export const btnBase = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50";
export const btnKinds = {
  primary: "bg-pine text-white hover:bg-forest",
  secondary: "border-[1.5px] border-pine bg-white text-pine hover:bg-mint",
  danger: "border-[1.5px] border-[#e2b8af] bg-white text-ember hover:bg-blush",
  plain: "text-pine hover:bg-mint",
};

export function Button({
  kind = "primary", busy, children, className = "", ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof btnKinds; busy?: boolean }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy} className={`${btnBase} ${btnKinds[kind]} ${className}`}>
      {busy ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-white p-4 ${className}`}>{children}</section>;
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn" | "error" | "ok"; children: React.ReactNode }) {
  const c = {
    info: "border-line bg-white text-ink",
    warn: "border-sandline bg-sand text-bark",
    error: "border-[#e2b8af] bg-blush text-ember",
    ok: "border-sage bg-mint text-forest",
  }[kind];
  return <div role={kind === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm font-semibold ${c}`}>{children}</div>;
}

export const inputCls = "block h-11 w-full rounded-xl border border-edge bg-white px-3.5 text-sm text-ink outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/20";
export const labelCls = "mb-1.5 block text-sm font-semibold";

export function Field({ id, label, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <input id={id} className={inputCls} {...rest} />
    </div>
  );
}

export function Tag({ kind = "green", children }: { kind?: "green" | "sand" | "red" | "grey"; children: React.ReactNode }) {
  const c = { green: "bg-mint text-forest", sand: "bg-sand text-bark", red: "bg-blush text-ember", grey: "bg-ivory text-muted" }[kind];
  return <span className={`whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold ${c}`}>{children}</span>;
}

export function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 border-b border-line py-2 text-sm last:border-0">
      <span className="text-muted">{k}</span>
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function Spinner() {
  return <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

export function Loading() {
  return <div className="flex flex-1 items-center justify-center gap-2 p-10 text-muted"><Spinner />Loading…</div>;
}

/** Top bar with the wordmark, the two sections and sign out. */
function TopBar() {
  const path = usePathname();
  const { profile, signOut } = useSession();
  const [alerts, setAlerts] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () => countOpenAlerts().then((n) => live && setAlerts(n)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => { live = false; clearInterval(t); };
  }, [path]);
  const items = [
    { href: "/jobs/", label: "Jobs" },
    { href: "/alerts/", label: "Alerts", count: alerts },
    { href: "/agents/", label: "Agents" },
    { href: "/partners/", label: "Partners" },
    { href: "/users/", label: "Users" },
    { href: "/tasks/", label: "Tasks" },
    { href: "/areas/", label: "Areas" },
  ];
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-forest text-white print:hidden">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-6 px-5">
        <div className="flex shrink-0 items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- static site: SVG logo */}
          <img src="/brand/hands-beyond-logo-white.svg" alt="Hands Beyond – trusted local help" width={1200} height={270} className="-ml-2 h-10 w-auto" />
          <span className="text-sm font-medium text-gold">Admin</span>
        </div>
        <nav aria-label="Main" className="flex gap-1">
          {items.map((i) => {
            const on = path?.startsWith(i.href.slice(0, -1));
            return (
              <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm ${on ? "bg-white/15 font-semibold" : "text-white/80 hover:text-white"}`}>
                {i.label}
                {"count" in i && !!i.count && <span className="ml-1.5 rounded-full bg-ember px-1.5 text-xs font-bold text-white">{i.count}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="hidden text-white/70 sm:inline">{profile?.email}</span>
          <button type="button" onClick={signOut} className="rounded-lg border border-white/30 px-3 py-1.5 hover:bg-white/10">Sign out</button>
        </div>
      </div>
    </header>
  );
}

/**
 * Every admin screen goes through this: not logged in -> login page;
 * logged in but not an admin -> a "no access" message.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const { ready, session, isAdmin, signOut } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (ready && isConfigured && !session) router.replace("/login/");
  }, [ready, session, router]);

  if (!isConfigured) return <div className="p-6"><Notice kind="warn">The admin site is not connected to the database yet (Supabase settings missing).</Notice></div>;
  if (!ready || !session) return <Loading />;
  if (!isAdmin) {
    return (
      <main className="mx-auto flex max-w-md flex-col gap-4 p-6 pt-20">
        <Notice kind="error">This login does not have admin access. Ask the Hands Beyond team to give it the admin role.</Notice>
        <Button kind="secondary" onClick={signOut}>Sign out</Button>
      </main>
    );
  }
  return (
    <>
      <TopBar />
      <main className="mx-auto w-full max-w-[1400px] p-5">{children}</main>
    </>
  );
}

/** Reads ?name= from the address (works with the static build). */
export function useQueryParam(name: string): string | null | undefined {
  const [v, setV] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setV(new URLSearchParams(window.location.search).get(name));
  }, [name]);
  return v;
}

/** A titled block with its own Save button. */
export function Section({ title, hint, children, onSave, busy, saved }: {
  title: string; hint?: string; children: React.ReactNode; onSave?: () => void; busy?: boolean; saved?: string;
}) {
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children}
      {onSave && (
        <div className="flex items-center gap-3">
          <Button busy={busy} onClick={onSave}>Save</Button>
          {saved && <span className="text-sm font-semibold text-forest">{saved}</span>}
        </div>
      )}
    </Card>
  );
}

export function Check({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-pine" />
      <span>{children}</span>
    </label>
  );
}
