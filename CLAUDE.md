# Hands Beyond website – rules for Claude Code

@AGENTS.md

## What this is
Phase 1 of Hands Beyond: the public, SEO-focused information website
(see the build plan doc). No logins, bookings or payments yet.

## Stack
- Next.js (App Router, TypeScript, Tailwind CSS v4), built as a **static export**
  (`output: "export"` in `next.config.ts`; build output in `out/`).
- Hosted on **Cloudflare Workers** static assets (free tier), configured in
  `wrangler.jsonc` (serves `out/`). No server code: no API routes,
  no server actions, no `cookies()`/`headers()`, no `runtime` exports.
- Supabase (Singapore region), project `byhjxzjzpmqxiiemxxgg`, shared with the
  agent app. Only the public (publishable/anon) key is used; access is controlled
  by row-level security in the database.
  - Build time: `scripts/fetch-catalog.mjs` (npm `prebuild`) saves task groups,
    tasks, highlights, sample prices and coverage to
    `src/data/catalog.generated.json`. Don't edit that file by hand.
  - Browser: customer sign-in (`src/lib/useAuth.ts`), Family & Places
    (`src/lib/useFamilyPlaces.ts`), booking requests (`RequestForm.tsx`) and the
    `interest` table (`supabase/interest.sql`), via `src/lib/supabase.ts`.

## Where things live
- `src/config/site.ts` – site name, URL, email, currency, **booking switch**.
- `src/data/services.ts` – types and helpers for task groups and tasks; the data
  itself comes from the database (see above). Pages are generated from it.
- `src/data/faqs.ts` – FAQs (also sent to Google as FAQ structured data).
- `src/components/BookButton.tsx` – the ONLY place that shows or hides booking.
- `src/data/homeServices.ts` – home page task section, built from the catalog:
  tasks ticked "Show on home page" in admin (`tasks.show_on_home`, first 4 per
  group; see `supabase/home_tasks.sql`). Home prices stay at $0.
- `src/data/homeFaqs.ts` – home page questions.
- `supabase/schema.sql` + `supabase/seed.sql` – the main database (tables,
  access rules, starting data) for the apps, from the database plan doc.
  Run once in the Supabase SQL Editor. The website does not use them yet.
- `src/app/page.tsx` + `src/components/hb/` – home page, site header and footer,
  built from the approved design preview. Their styles are in
  `src/styles/hb.css` (every rule is scoped to `.hb`).

- `agent/` – the separate agent web app (agent.handsbeyond.com): its own
  Next.js project, Cloudflare Worker and checks. See `agent/README.md`.
  Its database functions are in `supabase/agent_app.sql`.
- `admin/` – the admin app (Jobs, Agents, Users, Tasks). Its Tasks tab edits
  the task tables; its "Publish to website" button calls the Supabase function
  `supabase/functions/publish-website/` (Deno; kept out of the website's lint
  and type checks), which starts a Cloudflare rebuild of this website.

## Brand
- Home page, header and footer use the design variables in `src/styles/hb.css`
  (`--green`, `--gold`, `--ivory`, `--ink`, `--muted`, `--line` …).
- Other pages use Tailwind tokens in `src/app/globals.css` (`forest`, `pine`,
  `leaf`, `mint`, `clay`, `ember`, `blush`, `ink`, `muted`, `line`, `paper`),
  matched to the same palette. Use the tokens, not raw hex values.
- Fonts: DM Sans (body), DM Serif Display (large headings on the home page).
- Wordmark: "HANDSBEYOND" in the header and footer.

## Never do
- Never show a Book button directly; always use `<BookButton>`.
- Never put secrets (service-role keys, passwords) in code or in
  `NEXT_PUBLIC_*` variables. Only the Supabase anon key is allowed.
- Never present sample prices as final; keep the "sample" wording.
- Keep the home hero and the "What do you need help with?" section each
  fitting on one laptop screen (about 1366×650 of visible page).
- Don't add unconfirmed claims (e.g. "police-vetted", "escrow", response times,
  named cities, ratings). Home prices are $0 until the team confirms them.

## Checks before saving to GitHub
`npm run lint` and `npm run build` must both pass.
