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

## Checks before saving to GitHub

From this folder: `npm run lint` and `npm run build` must both pass.
