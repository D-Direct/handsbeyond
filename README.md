# Trusted Hands – public website (Phase 1)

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

## Deploy to Cloudflare Pages
1. Cloudflare dashboard > **Workers & Pages** > **Create** > **Pages** >
   **Connect to Git**, and pick this repository.
2. Framework preset: **Next.js (Static HTML Export)**.
   Build command: `npx next build`. Build output directory: `out`.
3. Add the variables from `.env.example` under **Environment variables**.
4. **Save and Deploy**. Every change saved to the `main` branch then goes
   live automatically; other branches get their own preview address.
