# Hands Beyond admin app (admin.handsbeyond.com)

A desktop web app for the Hands Beyond team:

- **Jobs**: every booking request from handsbeyond.com, grouped into
  Needs action / Waiting for agent / Confirmed / Finished / Cancelled.
  Open a job to see the customer, who receives help, the place (map pin),
  the task and date, then **send it to an approved agent**. Agents who do
  that task and cover that area are listed first. The job appears in the
  agent's app (agent.handsbeyond.com) to accept or decline. If they decline,
  it comes back to Needs action. An offer can be taken back, and a job can
  be cancelled with a reason.
- **Agents**: approve, pause or review agents, and approve tasks that need
  approval (instead of editing the `agents` table in Supabase).
- **Tasks**: add and edit task groups and tasks: website text, "what's
  included" points, sample prices, what the request form asks, and how jobs
  run (commission, agent approval, reply time, cancellation cut-off…), and
  whether it shows in the home page's "What do you need help with?" section
  (every ticked task in the group, two per row, in order).
  Tasks are never deleted: set them to **Hidden** instead, so old jobs keep
  them. Web addresses are fixed once created.
  Changes reach this app and the agent app straight away. The public website
  is built ahead of time, so the **Publish to website** button rebuilds it
  (live about 2–3 minutes later). The page shows how many saved changes are
  not on the website yet.

Phase 1 is manual assignment only. Automatic assignment is phase 2.

## How it works

- Next.js, built as plain static files (`out/`), served by its own
  Cloudflare Worker (`wrangler.jsonc`, name `handsbeyond-admin`).
- The browser talks to Supabase with the public anon key. The database's
  access rules (row-level security) only show bookings and agents to staff,
  and this app only lets in logins whose `profiles.role` is `admin`.
- No database changes are needed: it uses the existing `booking_offers`
  table and the `set_booking_status()` function, the same ones the agent
  app reads.

## One-time setup

1. **Make a login admin**: in Supabase > Table Editor > `profiles`, set the
   person's `role` to `admin`. (There is no sign-up on this site.)
2. **Cloudflare**: Workers & Pages > Create > Import a repository >
   `d-direct/handsbeyond`. Project name `handsbeyond-admin`, root directory
   `admin`, build command `npm run build`, deploy command
   `npx wrangler deploy`. Add the build variables from `.env.example`.
   Until this app is merged into `main`, the Worker's production branch is
   set to the app's working branch (Settings > Builds > Production branch).
   Switch it back to `main` after the merge.
   When approved, add the custom domain `admin.handsbeyond.com` under the
   Worker's Settings > Domains & Routes.

## Publish to website: one-time setup

The button calls the Supabase function `publish-website`
(`supabase/functions/publish-website/`), which keeps the Cloudflare link secret
and only works for admins.

1. Cloudflare > Workers & Pages > `handsbeyond` (the website) > Settings >
   Builds > Deploy Hooks: create a hook, name `admin-publish`, branch `main`.
   Copy the link.
2. Supabase > Edge Functions > Secrets: add `WEBSITE_DEPLOY_HOOK_URL` with
   that link.

## Checks before saving to GitHub

From this folder: `npm run lint` and `npm run build` must both pass.
