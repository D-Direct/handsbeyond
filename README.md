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
| Change a sample price or task wording | `src/data/services.ts` |
| Add or edit an FAQ | `src/data/faqs.ts` |
| Change the contact email or site address | `src/config/site.ts` |
| Turn booking buttons on | Cloudflare setting `NEXT_PUBLIC_BOOKING_ENABLED=true`, then redeploy |

## Booking switch
Booking buttons are **off** by default. While off, every "Book" button becomes
"Register interest". To turn them on later, set `NEXT_PUBLIC_BOOKING_ENABLED`
to `true` in Cloudflare and redeploy.

## Register interest form
1. In Supabase (Singapore region), open **SQL Editor**, paste
   `supabase/interest.sql` and click **Run**.
2. Copy **Project URL** and the **anon public** key from
   Project Settings > API into Cloudflare as `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then redeploy.
3. New sign-ups appear in Supabase > Table Editor > `interest`.

Until this is done, the form shows a friendly error with the contact email.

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
