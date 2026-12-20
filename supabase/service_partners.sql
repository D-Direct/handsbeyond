-- Service Partners, stage 1 (team review, Dec 2026). Safe to run again.
--
-- A Service Partner is a company that takes jobs from Hands Beyond, is paid
-- for them, and sends its own staff (agents) to do the work. Customers never
-- see the company: only the staff member, under the Hands Beyond name.
--
-- Everything here is additive: new tables, new blank columns. Independent
-- agents and existing jobs are unchanged.

-- 1. The companies ---------------------------------------------------------
create table if not exists public.service_partners (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  registration_no text,
  contact_name    text,
  phone           text,
  email           text,
  address         text,
  -- Hands Beyond's commission on this partner's jobs. Blank = the task's
  -- own commission (same as independent agents).
  commission_pct  numeric(5,2) check (commission_pct is null or commission_pct between 0 and 100),
  status          text not null default 'approved' check (status in ('approved', 'paused', 'removed')),
  contract_date   date,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Bank details kept apart, so later partner managers can read their company
-- record without seeing or changing where money is paid.
create table if not exists public.service_partner_bank (
  partner_id     uuid primary key references public.service_partners(id) on delete cascade,
  bank_name      text,
  branch         text,
  account_name   text,
  account_number text,
  updated_at     timestamptz not null default now()
);

alter table public.service_partners enable row level security;
alter table public.service_partner_bank enable row level security;

drop policy if exists "Admins manage partners" on public.service_partners;
create policy "Admins manage partners" on public.service_partners for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Staff read partners" on public.service_partners;
create policy "Staff read partners" on public.service_partners for select to authenticated
  using (public.is_staff());
drop policy if exists "Admins manage partner bank" on public.service_partner_bank;
create policy "Admins manage partner bank" on public.service_partner_bank for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 2. Staff: which company an agent works for -----------------------------
-- Blank partner_id = independent agent (as today). One or the other, never both.
alter table public.agents add column if not exists partner_id uuid references public.service_partners(id);
alter table public.agents add column if not exists partner_role text;
do $$ begin
  alter table public.agents add constraint agents_partner_role_check
    check ((partner_id is null and partner_role is null)
        or (partner_id is not null and partner_role in ('staff', 'manager')));
exception when duplicate_object then null; end $$;
create index if not exists agents_partner_idx on public.agents (partner_id);

-- 3. Jobs and earnings: which company is responsible / is paid ------------
alter table public.bookings add column if not exists partner_id uuid references public.service_partners(id);
create index if not exists bookings_partner_idx on public.bookings (partner_id);
alter table public.agent_earnings add column if not exists partner_id uuid references public.service_partners(id);
create index if not exists agent_earnings_partner_idx on public.agent_earnings (partner_id, status);

-- A job's company follows its assigned agent automatically.
create or replace function public.booking_set_partner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.agent_id is distinct from old.agent_id then
    new.partner_id := (select partner_id from public.agents where id = new.agent_id);
  end if;
  return new;
end $$;
revoke execute on function public.booking_set_partner() from public, anon, authenticated;
drop trigger if exists booking_set_partner on public.bookings;
create trigger booking_set_partner before insert or update of agent_id on public.bookings
  for each row execute function public.booking_set_partner();

-- 4. Commission: the partner's agreed rate when the agent works for one ---
create or replace function public.make_agent_earning(p_booking uuid, p_agent uuid, p_price numeric)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_task int;
  v_pct numeric;
  v_partner uuid;
  v_partner_pct numeric;
begin
  select task_id into v_task from public.bookings where id = p_booking;
  select a.partner_id, sp.commission_pct into v_partner, v_partner_pct
    from public.agents a left join public.service_partners sp on sp.id = a.partner_id
   where a.id = p_agent;
  v_pct := coalesce(v_partner_pct, public.task_commission_pct(v_task));
  insert into public.agent_earnings (booking_id, agent_id, partner_id, agreed_price, commission_pct, commission_amount)
  values (p_booking, p_agent, v_partner, p_price, v_pct, round(p_price * v_pct / 100, 2))
  on conflict (booking_id, agent_id) do update
     set partner_id = excluded.partner_id,
         agreed_price = excluded.agreed_price,
         commission_pct = excluded.commission_pct,
         commission_amount = excluded.commission_amount,
         status = 'pending';
end $$;

-- 5. Agents cannot move themselves into or out of a company --------------
create or replace function public.guard_agent() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('hb.trusted', true), '') = 'on' then
    return new;
  end if;
  if auth.uid() is not null and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'applied'; new.tier := 1; new.available := false;
      new.rating_avg := null; new.rating_count := 0;
      new.approved_at := null; new.approved_by := null;
      new.partner_id := null; new.partner_role := null;
    elsif (new.status, new.tier, new.rating_avg, new.rating_count, new.approved_at, new.approved_by, new.profile_id, new.partner_id, new.partner_role)
          is distinct from
          (old.status, old.tier, old.rating_avg, old.rating_count, old.approved_at, old.approved_by, old.profile_id, old.partner_id, old.partner_role) then
      raise exception 'Only staff can change an agent''s status, tier, rating or company';
    end if;
  end if;
  return new;
end $$;
