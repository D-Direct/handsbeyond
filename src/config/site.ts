/**
 * Site-wide settings. Business people can change the values in this file
 * without touching any page code.
 */

export const site = {
  name: "Hands Beyond",
  tagline: "at home",
  /** Full web address of the live site, used for Google (sitemap, links). */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://handsbeyond.pages.dev").replace(/\/$/, ""),
  description:
    "Trusted local help in Sri Lanka for the people and places you care about. Book vetted agents for welfare visits, house checks, errands, paperwork and more.",
  email: "hello@handsbeyond.lk",
  /** Country and area served, used in Google business details. */
  areaServed: "Sri Lanka",

  /**
   * BOOKING SWITCH
   * While this is false, every "Book" button is hidden and visitors are asked
   * to register their interest instead. Turn it on once the booking system
   * and payment gateway are live, by setting NEXT_PUBLIC_BOOKING_ENABLED=true
   * in Cloudflare (Settings > Environment variables) and redeploying.
   */
  bookingEnabled: process.env.NEXT_PUBLIC_BOOKING_ENABLED === "true",
  /** Where Book buttons go when the switch is on (built in Phase 3). */
  bookingPath: "/book",

  /**
   * Home page hero side card ("Visit Completed · Kandy"). Hidden for now;
   * the spot is kept for future promotions. Set to true to show it.
   */
  showHeroPromoCard: false,

  /**
   * Database (Supabase, Singapore). The publishable key is designed to be
   * public: what visitors can read or change is controlled by the database's
   * row-level security rules. Never put a secret or service-role key here.
   */
  supabaseUrl: (process.env.NEXT_PUBLIC_SUPABASE_URL || "https://byhjxzjzpmqxiiemxxgg.supabase.co").replace(/\/$/, ""),
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_5zWnCtKTHnYs4AVeMgOH9w_t8bUGWeE",

  /**
   * "Continue with Google" on the sign-in page. On, now that Google sign-in is
   * set up in Supabase (Authentication > Sign In / Providers > Google). To hide
   * it again, set NEXT_PUBLIC_GOOGLE_SIGN_IN=false in Cloudflare and redeploy.
   */
  googleSignIn: process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN !== "false",

  /**
   * The team's admin site. When an admin signs in on this website they are
   * sent there, already signed in. Change with NEXT_PUBLIC_ADMIN_URL in
   * Cloudflare once admin.handsbeyond.com is set up.
   */
  adminUrl: (process.env.NEXT_PUBLIC_ADMIN_URL || "https://handsbeyond-admin.handsbeyond.workers.dev").replace(/\/$/, ""),

  /**
   * The agent app. Agents who sign up or sign in on this website are sent
   * there, already signed in, to fill in their details and wait for approval.
   * Change with NEXT_PUBLIC_AGENT_URL in Cloudflare once agent.handsbeyond.com
   * is set up.
   */
  agentUrl: (process.env.NEXT_PUBLIC_AGENT_URL || "https://handsbeyond-agent.handsbeyond.workers.dev").replace(/\/$/, ""),

  /** Currency shown on sample prices, e.g. "LKR 12,000". */
  currency: "LKR",
  /** Service fee shown in the pricing guide (example only). */
  serviceFeePercent: 10,
};

export const nav = [
  { href: "/services/", label: "Services" },
  { href: "/how-it-works/", label: "How it works" },
  { href: "/pricing/", label: "Prices" },
  { href: "/trust-and-safety/", label: "Trust & safety" },
  { href: "/faq/", label: "FAQs" },
];

export const footerNav = [
  { href: "/about/", label: "About us" },
  { href: "/contact/", label: "Contact" },
  { href: "/join-as-an-agent/", label: "Join as an agent" },
  { href: "/register-interest/", label: "Register interest" },
  { href: "/privacy/", label: "Privacy" },
];
