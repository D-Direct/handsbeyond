"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "./Icon";
import { useLang, type TKey } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { isConfigured } from "@/lib/supabase";
import { canWork, seesMoney } from "@/lib/types";

/** One screen: header, scrolling content, optional bottom action bar and tabs. */
export function Screen({
  title, back, right, footer, tabs, children,
}: {
  title?: string; back?: string; right?: React.ReactNode; footer?: React.ReactNode; tabs?: boolean; children: React.ReactNode;
}) {
  return (
    <>
      {title && (
        <header className="sticky top-0 z-20 flex h-15 items-center gap-1.5 border-b border-line bg-white px-5 pt-[env(safe-area-inset-top)]">
          {back && (
            <Link href={back} aria-label="Back" className="-ml-2.5 flex h-11 w-11 items-center justify-center text-ink">
              <Icon name="back" size={24} />
            </Link>
          )}
          <h1 className="flex-1 truncate text-lg font-bold">{title}</h1>
          {right}
        </header>
      )}
      <main className="flex flex-1 flex-col gap-4 p-5">{children}</main>
      {footer && (
        <div className="sticky bottom-0 z-10 flex flex-col gap-2.5 border-t border-line bg-white px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      )}
      {tabs && <TabBar />}
    </>
  );
}

export function TabBar() {
  const { t } = useLang();
  const path = usePathname();
  const { agent } = useSession();
  const items: { href: string; label: TKey; icon: IconName }[] = [
    { href: "/jobs/", label: "jobs", icon: "jobs" },
    ...(seesMoney(agent) ? [{ href: "/earnings/", label: "earnings" as TKey, icon: "earn" as IconName }] : []),
    { href: "/messages/", label: "messages", icon: "msg" },
    { href: "/profile/", label: "profile", icon: "user" },
  ];
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-10 flex h-17 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      {items.map((i) => {
        const on = path?.startsWith(i.href.slice(0, -1));
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-1 text-xs ${on ? "font-bold text-pine" : "font-medium text-muted"}`}>
            <Icon name={i.icon} />
            <span>{t(i.label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}

const btnBase = "flex min-h-[50px] items-center justify-center gap-2 rounded-2xl px-4 text-base font-semibold disabled:opacity-50";
const btnKinds = {
  primary: "bg-pine text-white hover:bg-forest",
  secondary: "border-[1.5px] border-pine bg-white text-pine",
  danger: "border-[1.5px] border-[#e2b8af] bg-white text-ember",
  sos: "border-[1.5px] border-[#e2b8af] bg-blush text-ember",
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

export function ButtonLink({ href, kind = "primary", children, className = "" }: { href: string; kind?: keyof typeof btnKinds; children: React.ReactNode; className?: string }) {
  return <Link href={href} className={`${btnBase} ${btnKinds[kind]} ${className}`}>{children}</Link>;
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
  return <div role={kind === "error" ? "alert" : "status"} className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${c}`}>{children}</div>;
}

export const inputCls = "block h-12 w-full rounded-xl border border-edge bg-white px-3.5 text-base text-ink outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/20";
export const labelCls = "mb-1.5 block text-sm font-semibold";

export function Field({ id, label, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <input id={id} className={inputCls} {...rest} />
    </div>
  );
}

export function TextArea({ id, label, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string; label: string }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <textarea id={id} className={`${inputCls} h-28 resize-none py-3`} {...rest} />
    </div>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm ${on ? "border-pine bg-mint font-semibold text-forest" : "border-edge bg-white text-ink"}`}>
      {on && <Icon name="check" size={15} />}
      {children}
    </button>
  );
}

export function Tick({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-[1.5px] text-white ${on ? "border-pine bg-pine" : "border-edge bg-white"}`}>
      {on && <Icon name="check" size={15} />}
    </span>
  );
}

export function Row({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-0">
      <span className="text-sm text-muted">{k}</span>
      <span className={`text-right ${strong ? "text-lg font-bold text-forest" : "font-semibold"}`}>{v}</span>
    </div>
  );
}

export function Tag({ kind = "green", children }: { kind?: "green" | "sand" | "red" | "grey"; children: React.ReactNode }) {
  const c = { green: "bg-mint text-forest", sand: "bg-sand text-bark", red: "bg-blush text-ember", grey: "bg-ivory text-muted" }[kind];
  return <span className={`whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold ${c}`}>{children}</span>;
}

export function Spinner() {
  return <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

export function Loading() {
  const { t } = useLang();
  return <div className="flex flex-1 items-center justify-center gap-2 p-10 text-muted"><Spinner />{t("loading")}</div>;
}

export function Steps({ n }: { n: number }) {
  const { t } = useLang();
  return (
    <div className="flex gap-1.5" role="img" aria-label={t("stepOf", { n })}>
      {[1, 2, 3, 4].map((i) => <div key={i} className={`h-1.5 flex-1 rounded ${i <= n ? "bg-pine" : "bg-sage"}`} />)}
    </div>
  );
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <button type="button" onClick={() => setLang(lang === "si" ? "en" : "si")} aria-label="සිංහල / English"
      className="rounded-full border border-edge bg-white px-3 py-1.5 text-sm">
      {lang === "si" ? "English" : "සිංහල"}
    </button>
  );
}

/** Reads ?name= from the address (works with the static build). */
export function useQueryParam(name: string): string | null {
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setV(new URLSearchParams(window.location.search).get(name));
  }, [name]);
  return v;
}

/**
 * Sends people to the right place: not logged in -> login; no agent record ->
 * sign-up; not approved -> status. `need` says what this screen requires.
 */
export function useGuard(need: "login" | "agent" | "approved") {
  const { ready, session, agent } = useSession();
  const router = useRouter();
  const ok =
    ready && isConfigured && !!session &&
    (need === "login" || (!!agent && (need === "agent" || canWork(agent))));
  useEffect(() => {
    if (!ready || !isConfigured) return;
    if (!session) router.replace("/login/");
    else if (need !== "login" && !agent) router.replace("/join/profile/");
    else if (need === "approved" && agent && !canWork(agent)) router.replace("/status/");
  }, [ready, session, agent, need, router]);
  return ok;
}

export function NotConfigured() {
  const { t } = useLang();
  return <div className="p-5"><Notice kind="warn">{t("notConfigured")}</Notice></div>;
}
