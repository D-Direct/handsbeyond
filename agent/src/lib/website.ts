/**
 * Agents sign in and sign up on the main website (one login page for
 * everyone); it sends them back here already signed in, and says which
 * website it is (so a website preview gets agents back to that preview).
 * Otherwise NEXT_PUBLIC_WEBSITE_URL, or handsbeyond.com.
 */
const OURS = /^https:\/\/([a-z0-9-]+\.)*(handsbeyond\.com|handsbeyond\.workers\.dev)$/;
const KEY = "hb-website";

export function rememberWebsite(origin: string | null) {
  if (origin && OURS.test(origin)) window.localStorage.setItem(KEY, origin);
}

export function websiteUrl(): string {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(KEY);
    if (saved && OURS.test(saved)) return saved;
  }
  return (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://handsbeyond.com").replace(/\/$/, "");
}

/** The website's sign-in page, with the agent option picked. */
export function signInUrl(signedOut = false) {
  return `${websiteUrl()}/sign-in/?type=agent${signedOut ? "&signout=1" : ""}`;
}
