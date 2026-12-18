-- Job update messages (notifications queue).
--
-- When something happens on a job, a row is added to public.notifications.
-- Nothing is SENT from here: rows stay 'queued'. A separate sender (WhatsApp /
-- email, added later) picks up queued rows and marks them sent. Until then the
-- rows only show as "Updates" in the agent app and on the customer's account.
--
-- Customers get channel 'whatsapp'; agents get channel 'push' (in-app for now).
-- Template names here must match the approved WhatsApp message templates
-- (see docs/whatsapp-messages.md).
--
-- Safe to run more than once.

-- Adds one queued update. Skips silently when there is nobody to tell.
create or replace function public.hb_notify(
  p_profile uuid, p_channel public.notify_channel, p_template text, p_booking uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_profile is null then return; end if;
  insert into public.notifications (profile_id, channel, template, booking_id)
  values (p_profile, p_channel, p_template, p_booking);
end $$;
revoke all on function public.hb_notify(uuid, public.notify_channel, text, uuid) from public, anon, authenticated;

-- Profile ids of the customer and the agent of a job.
create or replace function public.hb_customer_profile(p_customer uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select profile_id from public.customers where id = p_customer
$$;
create or replace function public.hb_agent_profile(p_agent uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select profile_id from public.agents where id = p_agent
$$;
revoke all on function public.hb_customer_profile(uuid) from public, anon, authenticated;
revoke all on function public.hb_agent_profile(uuid) from public, anon, authenticated;

-- 1. New request and every status change of a job.
create or replace function public.notify_booking()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_cust  uuid := public.hb_customer_profile(new.customer_id);
  v_agent uuid := public.hb_agent_profile(new.agent_id);
begin
  if tg_op = 'INSERT' then
    perform public.hb_notify(v_cust, 'whatsapp', 'request_received', new.id);
    return new;
  end if;

  if new.status is not distinct from old.status then return new; end if;

  case new.status
    when 'awaiting_customer' then
      perform public.hb_notify(v_cust, 'whatsapp', 'price_to_accept', new.id);
    when 'confirmed' then
      perform public.hb_notify(v_cust, 'whatsapp', 'agent_assigned', new.id);
      perform public.hb_notify(v_agent, 'push', 'job_confirmed', new.id);
    when 'on_the_way' then
      perform public.hb_notify(v_cust, 'whatsapp', 'agent_on_the_way', new.id);
    when 'in_progress' then
      perform public.hb_notify(v_cust, 'whatsapp', 'visit_started', new.id);
    when 'done' then
      perform public.hb_notify(v_cust, 'whatsapp', 'visit_done', new.id);
    when 'cancelled' then
      perform public.hb_notify(v_cust, 'whatsapp', 'job_cancelled', new.id);
      perform public.hb_notify(v_agent, 'push', 'job_cancelled', new.id);
    when 'no_agent_found' then
      perform public.hb_notify(v_cust, 'whatsapp', 'no_agent_found', new.id);
    else
      null;
  end case;
  return new;
end $$;

drop trigger if exists notify_booking on public.bookings;
create trigger notify_booking
  after insert or update of status on public.bookings
  for each row execute function public.notify_booking();

-- 2. A job offered to an agent.
create or replace function public.notify_offer()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.hb_notify(public.hb_agent_profile(new.agent_id), 'push', 'job_offer', new.booking_id);
  return new;
end $$;

drop trigger if exists notify_offer on public.booking_offers;
create trigger notify_offer
  after insert on public.booking_offers
  for each row execute function public.notify_offer();

-- 3. Extra budget: asked by the agent, then approved or declined by the customer.
create or replace function public.notify_budget()
returns trigger
language plpgsql security definer set search_path = public as $$
declare v_customer uuid;
begin
  if tg_op = 'INSERT' then
    select customer_id into v_customer from public.bookings where id = new.booking_id;
    perform public.hb_notify(public.hb_customer_profile(v_customer), 'whatsapp', 'budget_request', new.booking_id);
  elsif new.status is distinct from old.status and new.decided_at is not null then
    perform public.hb_notify(public.hb_agent_profile(new.agent_id), 'push', 'budget_decided', new.booking_id);
  end if;
  return new;
end $$;

drop trigger if exists notify_budget on public.budget_requests;
create trigger notify_budget
  after insert or update of status on public.budget_requests
  for each row execute function public.notify_budget();

-- 4. Visit report sent to the customer.
create or replace function public.notify_report()
returns trigger
language plpgsql security definer set search_path = public as $$
declare v_customer uuid;
begin
  if new.sent_to_customer_at is not null
     and (tg_op = 'INSERT' or old.sent_to_customer_at is null) then
    select customer_id into v_customer from public.bookings where id = new.booking_id;
    perform public.hb_notify(public.hb_customer_profile(v_customer), 'whatsapp', 'report_ready', new.booking_id);
  end if;
  return new;
end $$;

drop trigger if exists notify_report on public.visit_reports;
create trigger notify_report
  after insert or update of sent_to_customer_at on public.visit_reports
  for each row execute function public.notify_report();

-- The sender looks for queued rows by status.
create index if not exists notifications_queued_idx
  on public.notifications (created_at) where status = 'queued';
create index if not exists notifications_profile_idx
  on public.notifications (profile_id, created_at desc);
