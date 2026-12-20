"use client";

import { createContext, useContext, useMemo } from "react";
import { makeT, type Messages, type Translator } from "./format";
import type { Lang } from "./config";

const Ctx = createContext<{ lang: Lang; messages: Messages }>({ lang: "en", messages: {} });

/** Gives client components the page's language and its texts. */
export function LangProvider({ lang, messages, children }: { lang: Lang; messages: Messages; children: React.ReactNode }) {
  const value = useMemo(() => ({ lang, messages }), [lang, messages]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): Lang {
  return useContext(Ctx).lang;
}

/** Translator for client components. */
export function useT(): Translator {
  const { lang, messages } = useContext(Ctx);
  return useMemo(() => makeT(lang, messages), [lang, messages]);
}
