-- WhatsApp messaging and per-job chat.
--
-- Needs supabase/notifications.sql first. Safe to run more than once.
--
-- * customers.whatsapp_opt_in: the customer agreed to get job updates and chat
--   messages on WhatsApp (WhatsApp's rules require this). Nothing is sent by
--   WhatsApp without it; the customer still sees everything on the job page.
-- * job_messages: one chat per job between the customer, the job's agent and
--   the Hands Beyond team. Agents never see the customer's phone number:
--   messages to the customer go out from the one Hands Beyond WhatsApp number.
-- * wa_inbox: WhatsApp messages that couldn't be matched to a job (unknown
--   number, or no open job). Only staff can read them.
--
-- Sending and receiving is done by the Edge Function supabase/functions/whatsapp/.

-- 1. Customer opt-in and the last time they wrote to us on WhatsApp
--    (free-form replies are only allowed within 24 hours of that).
alter table public.customers
  add column if not exists whatsapp_opt_in    boolean not null default false,
  add column if not exists whatsapp_opt_in_at timestamptz,
  add column if not exists wa_last_inbound_at timestamptz,
  -- WhatsApp's private ID for this customer ("BSUID"). Customers who use a
  -- WhatsApp username may hide their number; WhatsApp then sends only this ID.
  add column if not exists wa_user_id         text;
create unique index if not exists customers_wa_user_id_idx on public.customers (wa_user_id) where wa_user_id is not null;

create or replace function public.stamp_whatsapp_opt_in()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    new.whatsapp_opt_in_at := old.whatsapp_opt_in_at;
    -- Only the WhatsApp function (service role) records incoming messages and IDs.
    if current_user in ('authenticated', 'anon') then
      new.wa_last_inbound_at := old.wa_last_inbound_at;
      new.wa_user_id := old.wa_user_id;
    end if;
  elsif current_user in ('authenticated', 'anon') then
    new.wa_last_inbound_at := null;
    new.wa_user_id := null;
  end if;
  if new.whatsapp_opt_in is distinct from (tg_op = 'UPDATE' and old.whatsapp_opt_in) then
    new.whatsapp_opt_in_at := case when new.whatsapp_opt_in then now() else null end;
  end if;
  return new;
end $$;

drop trigger if exists stamp_whatsapp_opt_in on public.customers;
create trigger stamp_whatsapp_opt_in
  before insert or update on public.customers
  for each row execute function public.stamp_whatsapp_opt_in();

-- 2. Per-job chat.
create table if not exists public.job_messages (
  id             bigint generated always as identity primary key,
  booking_id     uuid not null references public.bookings(id) on delete cascade,
  sender         text not null check (sender in ('customer', 'agent', 'staff')),
  sender_profile uuid references public.profiles(id),
  body           text not null check (length(btrim(body)) between 1 and 2000),
  via            text not null default 'app' check (via in ('app', 'whatsapp')),
  -- For messages to the customer: WhatsApp delivery. null = not sent by WhatsApp.
  wa_status      text check (wa_status in ('queued', 'sent', 'delivered', 'read', 'failed')),
  wa_id          text,
  created_at     timestamptz not null default now()
);
create index if not exists job_messages_booking_idx on public.job_messages (booking_id, created_at);
create index if not exists job_messages_queued_idx on public.job_messages (created_at) where wa_status = 'queued';
create unique index if not exists job_messages_wa_id_idx on public.job_messages (wa_id) where wa_id is not null;

alter table public.job_messages enable row level security;
grant select on public.job_messages to authenticated;

drop policy if exists "Job chat readers" on public.job_messages;
create policy "Job chat readers" on public.job_messages for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.bookings b
      left join public.customers c on c.id = b.customer_id
      left join public.agents a on a.id = b.agent_id
      where b.id = job_messages.booking_id
        and (c.profile_id = auth.uid() or a.profile_id = auth.uid())
    )
  );
-- No insert/update/delete policies: writing goes through send_job_message()
-- and the whatsapp Edge Function (service role).

-- Sends a chat message on a job as the signed-in customer, agent or staff member.
create or replace function public.send_job_message(p_booking uuid, p_body text)
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_b      public.bookings;
  v_cust   public.customers;
  v_agent  uuid;
  v_sender text;
  v_body   text := btrim(coalesce(p_body, ''));
  v_id     bigint;
begin
  if length(v_body) = 0 then raise exception 'Please type a message'; end if;
  if length(v_body) > 2000 then raise exception 'Message is too long (2,000 characters at most)'; end if;

  select * into v_b from public.bookings where id = p_booking;
  if not found then raise exception 'Job not found'; end if;
  select * into v_cust from public.customers where id = v_b.customer_id;
  v_agent := public.hb_agent_profile(v_b.agent_id);

  if v_cust.profile_id = auth.uid() then v_sender := 'customer';
  elsif v_agent = auth.uid() then v_sender := 'agent';
  elsif public.is_staff() then v_sender := 'staff';
  else raise exception 'You are not part of this job';
  end if;

  if v_b.status in ('closed', 'cancelled') and v_sender <> 'staff' then
    raise exception 'This job is no longer open for messages';
  end if;

  insert into public.job_messages (booking_id, sender, sender_profile, body, via, wa_status)
  values (p_booking, v_sender, auth.uid(), v_body, 'app',
          case when v_sender <> 'customer' and v_cust.whatsapp_opt_in then 'queued' end)
  returning id into v_id;

  -- Let the agent know the customer wrote (shows in the agent app's Updates).
  if v_sender = 'customer' then
    perform public.hb_notify(v_agent, 'push', 'new_message', p_booking);
  end if;
  return v_id;
end $$;
revoke all on function public.send_job_message(uuid, text) from public, anon;
grant execute on function public.send_job_message(uuid, text) to authenticated;

-- 3. WhatsApp messages we couldn't match to a job (staff only).
create table if not exists public.wa_inbox (
  id          bigint generated always as identity primary key,
  from_phone  text,
  wa_user_id  text,
  customer_id uuid references public.customers(id) on delete set null,
  body        text not null,
  wa_id       text unique,
  check (from_phone is not null or wa_user_id is not null),
  handled_at  timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.wa_inbox enable row level security;
grant select, update on public.wa_inbox to authenticated;
drop policy if exists "Staff manage WhatsApp inbox" on public.wa_inbox;
create policy "Staff manage WhatsApp inbox" on public.wa_inbox for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
