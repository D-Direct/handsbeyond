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
- Supabase (Singapore region) only for the Register interest form, called
  from the browser with the public anon key (insert-only table, see `supabase/`).

## Where things live
- `src/config/site.ts` – site name, URL, email, currency, **booking switch**.
- `src/data/services.ts` – task groups, tasks, sample prices (from the
  "Tasks & Pricing" spreadsheet). Pages are generated from this file.
- `src/data/faqs.ts` – FAQs (also sent to Google as FAQ structured data).
- `src/components/BookButton.tsx` – the ONLY place that shows or hides booking.

## Brand
- Colours are Tailwind tokens in `src/app/globals.css` (`forest`, `pine`,
  `leaf`, `mint`, `clay`, `ember`, `blush`, `ink`, `muted`, `line`, `paper`).
  Use the tokens, not raw hex values.
- Fonts: Inter (body), Plus Jakarta Sans (headings, `font-display`).
- Logo: `src/app/icon.png` + "HANDS BEYOND / at home" wordmark (`Logo.tsx`).

## Never do
- Never show a Book button directly; always use `<BookButton>`.
- Never put secrets (service-role keys, passwords) in code or in
  `NEXT_PUBLIC_*` variables. Only the Supabase anon key is allowed.
- Never present sample prices as final; keep the "sample" wording.
- Keep the home page (Urgent banner + 7 group tiles + Book again tile) fitting
  on one 1366×768 desktop screen.

## Checks before saving to GitHub
`npm run lint` and `npm run build` must both pass.
