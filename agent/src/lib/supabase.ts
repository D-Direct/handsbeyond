import { createClient } from "@supabase/supabase-js";

/**
 * One Supabase connection for the whole app, made in the browser.
 * The anon key is public by design: the database's access rules decide what
 * each logged-in agent can read or change.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isConfigured = Boolean(url && anonKey);

export const supabase = createClient(url || "https://example.supabase.co", anonKey || "missing-key", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
});

/** "code" is a stop-gap until an email sender is set up (needs "Confirm email" off in Supabase). */
const method = process.env.NEXT_PUBLIC_LOGIN_METHOD;
export const loginMethod: "phone" | "email" | "code" =
  method === "phone" ? "phone" : method === "code" ? "code" : "email";

export const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE || "";

/** Turns a database error into a short message for the agent. */
export function errorText(e: unknown): string {
  if (!e) return "";
  if (typeof e === "string") return e;
  if (typeof e === "object" && e && "message" in e) return String((e as { message: unknown }).message);
  return "Something went wrong. Please try again.";
}
