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
  tasks ticked "Show on home page" in admin (`tasks.show_on_home`, all ticked tasks
  per group, two per row; the list scrolls on a laptop so the section still
  fits one screen; see `supabase/home_tasks.sql`). The task preview shows the
  task's sample price in LKR with a currency picker (estimate in the same row).
- `src/data/homeFaqs.ts` – home page questions.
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

## Languages (English, Sinhala, Tamil)
- Every visible website text lives in `src/i18n/text.json` (key → `en`, `si`, `ta`).
  Never write English text straight into a page or component: add a key and
  use `t("key")` (`getT(lang)` in server code, `useT()` in client code).
  `t.rich()` handles links/bold inside a sentence (`<Link>…</Link>` tags).
  An empty `si`/`ta` shows the English text until it is translated.
- Pages are written once in `src/views/*.tsx` (each takes `lang`). Thin
  wrappers render them at the English addresses (`src/app/(en)/…`) and at
  `/si/…` and `/ta/…` (`src/app/[lang]/…`). Add a new page in both trees.
- Links inside the site go through `t.href("/path/")` or `lp(lang, path)` so they
  keep the visitor's language. Metadata uses `pageMeta()` (canonical + hreflang).
- `scripts/set-html-lang.mjs` (npm `postbuild`) sets `<html lang>` on the
  Sinhala and Tamil pages. Noto Sans Sinhala / Tamil load only on those pages.
- The header switcher remembers the choice in the browser (`hb-lang`) and in
  `profiles.app_language` for signed-in customers.
- Task names and descriptions come from the database and stay in English for now.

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
  `NEXT_PUBLIC_*` variables. Only the Supabase anon key and the Google Maps
  browser key (restricted to handsbeyond.com in Google Cloud) are allowed.
- Never present sample prices as final; keep the "sample" wording.
- Keep the home hero and the "What do you need help with?" section each
  fitting on one laptop screen (about 1366×650 of visible page).
- Don't add unconfirmed claims (e.g. "police-vetted", "escrow", response times,
  named cities, ratings).

## Checks before saving to GitHub
`npm run lint` and `npm run build` must both pass.
