/** The main website (one sign-in page for everyone). Override with NEXT_PUBLIC_WEBSITE_URL. */
export const websiteUrl = (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://handsbeyond.com").replace(/\/$/, "");
