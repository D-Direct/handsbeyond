-- Daily exchange rates for "estimated price" in the customer's currency
-- (team review item 3, option B, Dec 2026). Safe to run again.
--
-- Prices stay in LKR. Once a day the database asks ExchangeRate-API's free
-- open-access service (https://www.exchangerate-api.com/docs/free, no key,
-- includes LKR, attribution link shown on the site) for today's rates and
-- saves them here. The website reads this table, so visitors never wait on
-- the outside service, and the rate can later be recorded with each payment.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create table if not exists public.exchange_rates (
  currency   char(3) primary key,
  per_lkr    numeric(24,12) not null check (per_lkr > 0),  -- units of this currency for LKR 1
  rates_date timestamptz,                                   -- when the provider last updated
  updated_at timestamptz not null default now()
);
alter table public.exchange_rates enable row level security;
drop policy if exists "Anyone reads exchange rates" on public.exchange_rates;
create policy "Anyone reads exchange rates" on public.exchange_rates for select to anon, authenticated using (true);

-- The customer's chosen display currency (blank = LKR).
alter table public.customers add column if not exists preferred_currency char(3);

-- Step 1 (daily): ask for today's rates. pg_net answers in the background.
create or replace function public.fx_request() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v_id bigint;
begin
  v_id := net.http_get('https://open.er-api.com/v6/latest/LKR');
  insert into public.settings (key, value, description)
  values ('fx_request_id', v_id::text, 'Last exchange-rate request (filled in automatically)')
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;

-- Step 2 (a few minutes later): save the answer. Keeps yesterday's rates if
-- anything went wrong.
create or replace function public.fx_store() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_status int;
  v_body text;
  j jsonb;
begin
  select r.status_code, r.content into v_status, v_body
    from net._http_response r
   where r.id = (select value::bigint from public.settings where key = 'fx_request_id');
  if v_status is distinct from 200 or v_body is null then return; end if;
  j := v_body::jsonb;
  if j->>'result' is distinct from 'success' then return; end if;
  insert into public.exchange_rates (currency, per_lkr, rates_date, updated_at)
  select e.key, e.value::numeric, to_timestamp((j->>'time_last_update_unix')::bigint), now()
    from jsonb_each_text(j->'rates') e
   where e.value::numeric > 0
  on conflict (currency) do update
     set per_lkr = excluded.per_lkr, rates_date = excluded.rates_date, updated_at = now();
end $$;

revoke execute on function public.fx_request() from public, anon, authenticated;
revoke execute on function public.fx_store() from public, anon, authenticated;

-- Daily at 00:10 and 00:20 UTC (5:40 / 5:50 AM in Sri Lanka).
select cron.schedule('fx-request', '10 0 * * *', 'select public.fx_request()');
select cron.schedule('fx-store', '20 0 * * *', 'select public.fx_store()');
