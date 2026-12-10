-- Waitlist / "Register interest" table for the Phase 1 website.
-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Anyone visiting the website can ADD a row, but nobody can READ rows
-- through the website. You see the entries in Supabase > Table Editor.

create table if not exists public.interest (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  role        text not null default 'customer' check (role in ('customer', 'agent')),
  name        text not null check (char_length(name) between 1 and 200),
  email       text not null check (char_length(email) between 3 and 320),
  phone       text check (char_length(phone) <= 50),
  country     text check (char_length(country) <= 100),
  area        text check (char_length(area) <= 200),
  task        text check (char_length(task) <= 100),
  message     text check (char_length(message) <= 4000),
  consent     boolean not null,
  source_page text check (char_length(source_page) <= 200)
);

alter table public.interest enable row level security;

-- Website visitors (the "anon" role) may only insert, and only with consent ticked.
drop policy if exists "Website can add interest" on public.interest;
create policy "Website can add interest"
  on public.interest for insert
  to anon
  with check (consent = true);

-- No select/update/delete policies: the public website cannot read or change rows.
revoke select, update, delete on public.interest from anon;
grant insert on public.interest to anon;
