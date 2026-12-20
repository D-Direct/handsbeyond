"use client";

import { usePathname } from "next/navigation";
import { useLang } from "@/i18n/client";
import { langNames, langs, lp, splitLangPath, LANG_STORAGE_KEY, type Lang } from "@/i18n/config";
import { db } from "@/lib/supabase";

/** Remember the choice on this browser and, for a signed-in visitor, on their account. */
export async function rememberLanguage(lang: Lang) {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* private mode: fine */
  }
  try {
    const { data } = await db().auth.getSession();
    const id = data.session?.user.id;
    if (id) await db().from("profiles").update({ app_language: lang }).eq("id", id);
  } catch {
    /* not saved to the account: the browser still remembers it */
  }
}

/**
 * "EN · සිං · த" in the header. Each language is written in its own script.
 * Opens the same page in the other language.
 */
export function LanguageSwitcher({ className = "", onPick }: { className?: string; onPick?: () => void }) {
  const lang = useLang();
  const { path } = splitLangPath(usePathname() || "/");
  return (
    <nav className={`lang-pick ${className}`} aria-label="Language · භාෂාව · மொழி">
      {langs.map((l, i) => (
        <span key={l}>
          {i > 0 && <span aria-hidden="true" className="lang-sep">·</span>}
          {l === lang ? (
            <span className="lang-current" lang={l} aria-current="true" title={langNames[l].full}>
              {langNames[l].short}
            </span>
          ) : (
            <a
              href={lp(l, path)}
              lang={l}
              hrefLang={l}
              title={langNames[l].full}
              onClick={async (e) => {
                e.preventDefault();
                onPick?.();
                await rememberLanguage(l);
                window.location.assign(lp(l, path) + window.location.search + window.location.hash);
              }}
            >
              {langNames[l].short}
            </a>
          )}
        </span>
      ))}
    </nav>
  );
}
