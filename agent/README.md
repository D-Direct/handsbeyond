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
2. **Login**: agents sign in and sign up on the main website
   (`/sign-in/`, "I want to work as an agent"), which sends them here
   already signed in. This app has no login page of its own: signed-out
   visitors are sent to the website, and signing out here signs out there
   too. Set `NEXT_PUBLIC_WEBSITE_URL` if the website is not at
   `https://handsbeyond.com`. Language is changed in the app (Profile, or
   the switch at the top of each screen).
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
