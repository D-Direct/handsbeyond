# Hands Beyond – public website (Phase 1)

The public information website: home page, 8 service groups, 33 task pages,
How it works, Trust & safety, Sample prices, FAQs, About, Contact,
Join as an agent and a Register interest form.

## Run it on your computer
```bash
npm install
npm run dev        # open http://localhost:3000
```

## Common changes (no coding needed)
| I want to… | Edit |
|---|---|
| Change a sample price, task wording or coverage area | Supabase Table Editor (`tasks`, `task_highlights`, `task_groups`, `towns`), then redeploy in Cloudflare |
| Add or edit an FAQ | `src/data/faqs.ts` |
| Change the contact email or site address | `src/config/site.ts` |
| Turn booking buttons on | Cloudflare setting `NEXT_PUBLIC_BOOKING_ENABLED=true`, then redeploy |

## Booking switch
Booking buttons are **off** by default. While off, every "Book" button becomes
"Register interest". To turn them on later, set `NEXT_PUBLIC_BOOKING_ENABLED`
to `true` in Cloudflare and redeploy.

## Database (Supabase)
The site uses the Hands Beyond Supabase project (Singapore) in two ways:

1. **When the site is built**, `scripts/fetch-catalog.mjs` reads task groups,
   tasks, "what's included" points, sample prices and coverage areas, and saves
   them to `src/data/catalog.generated.json`. The pages are built from that file,
   so Google sees normal pages. After changing these in Supabase, **redeploy**
   in Cloudflare (Workers & Pages > handsbeyond > Deployments) to publish them.
   If the database can't be reached during a build, the last saved copy is used.
2. **In the visitor's browser**, for customer accounts:
   - Sign in / Create account (`/sign-in/`) with email and password
     (Google sign-in too, once switched on, see below).
   - My account (`/account/`): details and the customer's requests.
   - Family & Places (`/family-and-places/`): saved people and places.
   - Home page request form: saves a booking request (status "requested").
   - Register interest and "Join as a local agent": the `interest` table
     (`supabase/interest.sql`).

What each visitor can see or change is enforced by the database's row-level
security rules, so the public key in `src/config/site.ts` is safe to publish.

### Turning on Google sign-in
1. Google Cloud Console: create an OAuth client (Web application) with the
   redirect URL shown in Supabase > Authentication > Sign In / Providers > Google.
2. Paste its Client ID and Secret into that Supabase page and enable Google.
3. Supabase > Authentication > URL Configuration: Site URL
   `https://handsbeyond.com`, and add `https://handsbeyond.com/**` to Redirect URLs.
4. Cloudflare: set `NEXT_PUBLIC_GOOGLE_SIGN_IN=true` and redeploy.

## Deploy to Cloudflare (Workers)
The repository includes `wrangler.jsonc`, which tells Cloudflare to serve the
built `out` folder as a static website.

1. Cloudflare dashboard > **Workers & Pages** > **Create** > **Import a repository**,
   and pick this repository. The Worker name must be `handsbeyond` (as in `wrangler.jsonc`).
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
3. Add the variables from `.env.example` under **Settings > Build > Variables**.
   They are used while building, so redeploy after changing them.
4. Every change saved to `main` goes live automatically; pull requests get
   their own preview address.
