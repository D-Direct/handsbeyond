/** The page to return to after signing in (?next=/...), only ever a page on this site. */
export function nextPath(fallback = "/account/") {
  if (typeof window === "undefined") return fallback;
  const n = new URLSearchParams(window.location.search).get("next") || "";
  return n.startsWith("/") && !n.startsWith("//") ? n : fallback;
}
