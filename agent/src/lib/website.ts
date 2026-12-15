/**
 * Agents sign in and sign up on the main website (one login page for
 * everyone); it sends them back here already signed in, and says which
 * website it is. Only a website *preview* is remembered (so testing a preview
 * gets agents back to that preview); otherwise NEXT_PUBLIC_WEBSITE_URL, or
 * handsbeyond.com, so the live app never sends people to a workers.dev address.
 */
const PREVIEW = /^https:\/\/[a-z0-9-]+-handsbeyond\.handsbeyond\.workers\.dev$/;
const KEY = "hb-website";

export function rememberWebsite(origin: string | null) {
  if (!origin) return;
  if (PREVIEW.test(origin)) window.localStorage.setItem(KEY, origin);
  else window.localStorage.removeItem(KEY);
}

export function websiteUrl(): string {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(KEY);
    if (saved && PREVIEW.test(saved)) return saved;
    if (saved) window.localStorage.removeItem(KEY);
  }
  return (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://handsbeyond.com").replace(/\/$/, "");
}

/** The website's sign-in page, with the agent option picked. */
export function signInUrl(signedOut = false) {
  return `${websiteUrl()}/sign-in/?type=agent${signedOut ? "&signout=1" : ""}`;
}
