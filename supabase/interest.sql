-- Waitlist / "Register interest" table for the website (also used by
-- "Join as a local agent" on the home page request form).
-- Applied to the live database in December 2026; kept here for reference.
-- Anyone visiting the website can ADD a row, but nobody can READ rows
-- through the website. You see the entries in Supabase > Table Editor.

create table if not exists public.interest (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  role        text not null default 'customer' check (role in ('customer', 'agent')),
  name        text not null check (char_length(name) between 1 and 200),
  email       text check (char_length(email) between 3 and 320),
  phone       text check (char_length(phone) <= 50),
  country     text check (char_length(country) <= 100),
  area        text check (char_length(area) <= 200),
  task        text check (char_length(task) <= 100),
  message     text check (char_length(message) <= 4000),
  consent     boolean not null,
  source_page text check (char_length(source_page) <= 200)
);

alter table public.interest enable row level security;

-- Website visitors (signed in or not) may only insert, and only with consent ticked.
drop policy if exists "Website can add interest" on public.interest;
create policy "Website can add interest"
  on public.interest for insert
  to anon, authenticated
  with check (consent = true);

-- Staff (coordinators and admins) can read the list in the admin tools.
drop policy if exists "Staff read interest" on public.interest;
create policy "Staff read interest"
  on public.interest for select
  to authenticated
  using (public.is_staff());

-- The public website cannot read, change or delete rows.
revoke all on public.interest from anon, authenticated;
grant insert on public.interest to anon, authenticated;
grant select on public.interest to authenticated;

-- December 2026: email is optional (the /apply/ agent sign-up link asks for a
-- WhatsApp number; many applicants have no email). Applied to the live database.
alter table public.interest alter column email drop not null;
