# Hands Beyond agent app (agent.handsbeyond.com)

A phone-first web app for Hands Beyond agents: sign up, choose tasks and
work areas, upload documents, get and accept jobs, do the visit steps
(on my way, start photo, receipts, extra budget, finish photos) and see
earnings. Sinhala first, with an English switch.

It is a separate app from the public website (the repository root).
Changing this folder does not change handsbeyond.com.

## How it works

- Next.js, built as plain static files (`out/`), served by its own
  Cloudflare Worker (`wrangler.jsonc`, name `handsbeyond-agent`).
- All data lives in Supabase. The phone talks to Supabase directly with
  the public anon key; the database's access rules decide what each agent
  can see or change. Job actions (accept, suggest a price, take an open
  job, hand a job back) are database functions in
  `../supabase/agent_app.sql`, so the phase 2 mobile app can reuse them.
- Words on screen are in `src/lib/i18n.tsx` (Sinhala and English).

## One-time setup

1. **Database**: after `supabase/schema.sql` and `seed.sql`, run
   `supabase/agent_app.sql` in Supabase > SQL Editor. It adds private file
   storage and the job functions. Safe to run again.
2. **Supabase login settings** (Authentication):
   - URL Configuration > Redirect URLs: add the app's addresses, e.g.
     `https://agent.handsbeyond.com/**` and the Cloudflare preview address.
   - Email login (for now): Email Templates > Magic Link: add `{{ .Token }}`
     so the email shows a 6-digit code as well as the link.
   - SMS login (later): Providers > Phone: connect an SMS provider, then set
     `NEXT_PUBLIC_LOGIN_METHOD=phone`.
3. **Cloudflare**: Workers & Pages > Create > Import a repository >
   `d-direct/handsbeyond`. Project name `handsbeyond-agent`, root directory
   `agent`, build command `npm run build`, deploy command
   `npx wrangler deploy`. Add the build variables from `.env.example`.
   Until this app is merged into `main`, the Worker's production branch is
   set to the app's working branch (Settings > Builds > Production branch).
   Switch it back to `main` after the merge.
   When approved, add the custom domain `agent.handsbeyond.com` under the
   Worker's Settings > Domains & Routes.
4. **Approving an agent** (until the coordinator dashboard exists): in
   Supabase > Table Editor > `agents`, set `status` to `approved`.

## Checks before saving to GitHub

From this folder: `npm run lint` and `npm run build` must both pass.
