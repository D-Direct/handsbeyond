/**
 * Agents sign in and sign up on the main website (one login page for
 * everyone); it sends them back here already signed in.
 *
 * On a Cloudflare preview address ("<name>-handsbeyond-agent.<account>.workers.dev")
 * the website preview with the same name is used, so a preview can be tried
 * end to end. Otherwise NEXT_PUBLIC_WEBSITE_URL, or handsbeyond.com.
 */
export function websiteUrl(): string {
  if (typeof window !== "undefined") {
    const m = window.location.hostname.match(/^(.+)-handsbeyond-agent\.handsbeyond\.workers\.dev$/);
    if (m) return `https://${m[1]}-handsbeyond.handsbeyond.workers.dev`;
  }
  return (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://handsbeyond.com").replace(/\/$/, "");
}

/** The website's sign-in page, with the agent option picked. */
export function signInUrl(signedOut = false) {
  return `${websiteUrl()}/sign-in/?type=agent${signedOut ? "&signout=1" : ""}`;
}
