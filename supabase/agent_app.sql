-- =====================================================================
-- Hands Beyond: additions for the agent web app (agent.handsbeyond.com)
-- Run AFTER schema.sql and seed.sql (Supabase > SQL Editor > paste > Run).
-- Safe to run more than once.
--
-- Adds:
--   1. Private file storage for agent photos, documents and job photos.
--   2. Job actions the agent app calls (list jobs, accept, suggest a price,
--      take an open job, withdraw). They check every rule inside the
--      database, so the phone app (phase 2) can reuse them unchanged.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. File storage (all private; files are shown with short-lived links)
--    agent-files : <login id>/photo.jpg, <login id>/nic-front.jpg ...
--    job-photos  : <booking id>/<file>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('agent-files', 'agent-files', false, 10485760,
   array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']),
  ('job-photos',  'job-photos',  false, 10485760,
   array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

drop policy if exists "Agent files: own folder" on storage.objects;
create policy "Agent files: own folder" on storage.objects for all to authenticated
  using (bucket_id = 'agent-files'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()))
  with check (bucket_id = 'agent-files'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));

drop policy if exists "Job photos: read" on storage.objects;
create policy "Job photos: read" on storage.objects for select to authenticated
  using (bucket_id = 'job-photos'
         and exists (select 1 from public.bookings b
                     where b.id::text = (storage.foldername(name))[1] and public.can_see_booking(b.id)));

drop policy if exists "Job photos: assigned agent adds" on storage.objects;
create policy "Job photos: assigned agent adds" on storage.objects for insert to authenticated
  with check (bucket_id = 'job-photos'
         and (public.is_staff() or exists (
               select 1 from public.bookings b
                where b.id::text = (storage.foldername(name))[1]
                  and b.agent_id = public.my_agent_id()
                  and b.status in ('confirmed', 'on_the_way', 'in_progress', 'done'))));

-- ---------------------------------------------------------------------
-- 2. Helpers
-- ---------------------------------------------------------------------

-- Commission % for a task: the task's own value, else the default setting.
create or replace function public.task_commission_pct(p_task int) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select commission_pct from public.tasks where id = p_task),
    (select value::numeric from public.settings where key = 'commission_pct'),
    10)
$$;

-- The agent's share of a booking before commission: price lines paid to the
-- agent (not item budgets, which are passed through). Falls back to the
-- booking total when no lines exist yet.
create or replace function public.booking_agent_price(p_booking uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select sum(amount) from public.booking_price_lines
      where booking_id = p_booking and payee = 'agent'
        and line_type not in ('tip', 'cancellation_fee')
        and status <> 'refunded'),
    (select total_price from public.bookings where id = p_booking),
    0)
$$;

-- Does a booking's place fall in one of the agent's work areas?
create or replace function public.booking_in_agent_area(p_booking uuid, p_agent uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.bookings b
      join public.places p on p.id = b.place_id
      join public.agent_areas a on a.agent_id = p_agent
     where b.id = p_booking
       and a.district_id = coalesce(p.district_id, (select t.district_id from public.towns t where t.id = p.town_id))
       and (a.town_id is null or a.town_id = p.town_id))
$$;

-- Creates (or refreshes) the agent's pending earning when they take a job.
create or replace function public.make_agent_earning(p_booking uuid, p_agent uuid, p_price numeric)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_task int;
  v_pct numeric;
begin
  select task_id into v_task from public.bookings where id = p_booking;
  v_pct := public.task_commission_pct(v_task);
  insert into public.agent_earnings (booking_id, agent_id, agreed_price, commission_pct, commission_amount)
  values (p_booking, p_agent, p_price, v_pct, round(p_price * v_pct / 100, 2))
  on conflict (booking_id, agent_id) do update
     set agreed_price = excluded.agreed_price,
         commission_pct = excluded.commission_pct,
         commission_amount = excluded.commission_amount,
         status = 'pending';
end $$;

-- The job actions below update offers on the agent's behalf (e.g. withdrawing
-- other agents' offers once one accepts). They mark the transaction as
-- trusted; this replaces guard_offer from schema.sql to allow that.
-- Apps cannot set this flag: set_config is not callable through the API.
create or replace function public.guard_offer() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('hb.trusted', true), '') = 'on' then
    return new;
  end if;
  if auth.uid() is not null and not public.is_staff() then
    if (new.booking_id, new.agent_id, new.sent_at, new.reply_by, new.accepted_by_customer)
       is distinct from (old.booking_id, old.agent_id, old.sent_at, old.reply_by, old.accepted_by_customer)
       or old.response <> 'waiting'
       or new.response not in ('accepted', 'declined', 'counter_offer', 'quote') then
      raise exception 'This offer can no longer be changed';
    end if;
    new.responded_at := now();
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 3. What the agent sees
-- ---------------------------------------------------------------------

-- All of my jobs: offers waiting for me, and jobs assigned to me.
-- No address or phone here; those come from agent_job_details() once confirmed.
create or replace function public.agent_my_jobs()
returns table (
  booking_id uuid, reference text, status public.booking_status,
  task_id int, task_name_en text, task_name_si text,
  town_name text, district_name text,
  scheduled_start timestamptz, scheduled_end timestamptz, duration_text text,
  scope text, notes text, is_urgent boolean,
  receiving_party_first_name text,
  offer_id uuid, offer_response public.offer_response, reply_by timestamptz,
  proposed_amount numeric,
  agent_price numeric, commission_pct numeric, you_earn numeric,
  counter_offer_max_ratio numeric, is_mine boolean)
language sql stable security definer set search_path = public as $$
  with me as (select public.my_agent_id() as id)
  select b.id, b.reference, b.status,
         t.id, t.name_en, t.name_si,
         tw.name_en, d.name_en,
         b.scheduled_start, b.scheduled_end, t.duration_text,
         b.scope, b.notes, b.is_urgent,
         split_part(r.full_name, ' ', 1),
         o.id, o.response, o.reply_by, o.proposed_amount,
         public.booking_agent_price(b.id),
         public.task_commission_pct(t.id),
         round(public.booking_agent_price(b.id) * (1 - public.task_commission_pct(t.id) / 100), 2),
         t.counter_offer_max_ratio,
         coalesce(b.agent_id = me.id, false)
    from me
    join public.bookings b
      on b.agent_id = me.id
      or exists (select 1 from public.booking_offers x where x.booking_id = b.id and x.agent_id = me.id)
    join public.tasks t on t.id = b.task_id
    left join public.booking_offers o on o.booking_id = b.id and o.agent_id = me.id
    left join public.places p on p.id = b.place_id
    left join public.towns tw on tw.id = p.town_id
    left join public.districts d on d.id = coalesce(p.district_id, tw.district_id)
    left join public.receiving_parties r on r.id = b.receiving_party_id
   where me.id is not null
   order by b.scheduled_start
$$;

-- Open jobs anyone matching can take: task set to "open to agent pool",
-- in one of my approved tasks and my work areas, not yet taken.
create or replace function public.agent_open_jobs()
returns table (
  booking_id uuid, reference text, task_id int, task_name_en text, task_name_si text,
  town_name text, district_name text,
  scheduled_start timestamptz, scheduled_end timestamptz, duration_text text,
  scope text, is_urgent boolean, agent_price numeric, commission_pct numeric, you_earn numeric)
language sql stable security definer set search_path = public as $$
  with me as (
    select a.id from public.agents a
     where a.profile_id = auth.uid() and a.status = 'approved' and a.available)
  select b.id, b.reference, t.id, t.name_en, t.name_si,
         tw.name_en, d.name_en,
         b.scheduled_start, b.scheduled_end, t.duration_text,
         b.scope, b.is_urgent,
         public.booking_agent_price(b.id),
         public.task_commission_pct(t.id),
         round(public.booking_agent_price(b.id) * (1 - public.task_commission_pct(t.id) / 100), 2)
    from me
    join public.bookings b on b.agent_id is null and b.status = 'requested' and b.scheduled_start > now()
    join public.tasks t on t.id = b.task_id and t.assignment = 'open_pool' and t.status = 'live'
    join public.agent_tasks at on at.agent_id = me.id and at.task_id = t.id and at.approval_status = 'approved'
    left join public.places p on p.id = b.place_id
    left join public.towns tw on tw.id = p.town_id
    left join public.districts d on d.id = coalesce(p.district_id, tw.district_id)
   where public.booking_in_agent_area(b.id, me.id)
     and not exists (select 1 from public.booking_offers o
                      where o.booking_id = b.id and o.agent_id = me.id and o.response in ('declined', 'withdrawn'))
   order by b.scheduled_start
$$;

-- ---------------------------------------------------------------------
-- 4. What the agent does
-- ---------------------------------------------------------------------

-- Reply to an offer the coordinator sent me.
--   accepted      -> job is mine and confirmed (the customer paid when booking)
--   declined      -> coordinator offers it to someone else
--   counter_offer -> my price goes to the customer (one counter, within the task's limit)
create or replace function public.agent_reply_offer(
  p_offer uuid, p_response public.offer_response,
  p_amount numeric default null, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  o public.booking_offers%rowtype;
  b public.bookings%rowtype;
  v_agent uuid := public.my_agent_id();
  v_max numeric;
  v_price numeric;
begin
  perform set_config('hb.trusted', 'on', true);
  select * into o from public.booking_offers where id = p_offer for update;
  if o.id is null or o.agent_id is distinct from v_agent then raise exception 'Offer not found'; end if;
  if o.response <> 'waiting' then raise exception 'You have already replied to this offer'; end if;
  if o.reply_by is not null and o.reply_by < now() then raise exception 'The time to reply has passed'; end if;
  select * into b from public.bookings where id = o.booking_id for update;
  if b.agent_id is not null and b.agent_id <> v_agent then raise exception 'This job has already been taken'; end if;
  if b.status not in ('requested', 'offered') then raise exception 'This job is no longer open'; end if;

  if p_response = 'accepted' then
    update public.booking_offers set response = 'accepted', responded_at = now() where id = p_offer;
    v_price := public.booking_agent_price(b.id);
    update public.bookings set agent_id = v_agent, status = 'confirmed' where id = b.id;
    insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
    values (b.id, b.status, 'confirmed', auth.uid(), 'agent', 'Agent accepted the offer');
    -- Any other offers for this job are withdrawn.
    update public.booking_offers set response = 'withdrawn'
     where booking_id = b.id and id <> p_offer and response = 'waiting';
    perform public.make_agent_earning(b.id, v_agent, v_price);

  elsif p_response = 'declined' then
    update public.booking_offers set response = 'declined', responded_at = now(), reason = p_reason where id = p_offer;

  elsif p_response = 'counter_offer' then
    if p_amount is null or p_amount <= 0 then raise exception 'Enter your price'; end if;
    select counter_offer_max_ratio into v_max from public.tasks where id = b.task_id;
    v_price := public.booking_agent_price(b.id);
    if v_max is not null and v_price > 0 and p_amount > v_price * v_max then
      raise exception 'The most you can ask for this job is %', round(v_price * v_max);
    end if;
    update public.booking_offers
       set response = 'counter_offer', responded_at = now(), proposed_amount = p_amount, reason = p_reason
     where id = p_offer;
    update public.bookings set status = 'awaiting_customer' where id = b.id;
    insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
    values (b.id, b.status, 'awaiting_customer', auth.uid(), 'agent', 'Agent suggested a price');
  else
    raise exception 'Not a valid reply';
  end if;
end $$;

-- Take an open job (task set to "open to agent pool"). First to tap wins.
create or replace function public.agent_take_open_job(p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  b public.bookings%rowtype;
  v_agent uuid;
  v_price numeric;
begin
  perform set_config('hb.trusted', 'on', true);
  select a.id into v_agent from public.agents a
   where a.profile_id = auth.uid() and a.status = 'approved';
  if v_agent is null then raise exception 'Only approved agents can take jobs'; end if;
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null or b.agent_id is not null or b.status <> 'requested' then
    raise exception 'Sorry, another agent has already taken this job';
  end if;
  if not exists (select 1 from public.tasks t where t.id = b.task_id and t.assignment = 'open_pool') then
    raise exception 'This job is assigned by Hands Beyond';
  end if;
  if not exists (select 1 from public.agent_tasks
                  where agent_id = v_agent and task_id = b.task_id and approval_status = 'approved') then
    raise exception 'This task is not one of your approved tasks';
  end if;
  if not public.booking_in_agent_area(b.id, v_agent) then
    raise exception 'This job is outside your work areas';
  end if;

  v_price := public.booking_agent_price(b.id);
  update public.bookings set agent_id = v_agent, status = 'confirmed' where id = b.id;
  insert into public.booking_offers (booking_id, agent_id, response, responded_at)
  values (b.id, v_agent, 'accepted', now())
  on conflict (booking_id, agent_id) do update set response = 'accepted', responded_at = now();
  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  values (b.id, b.status, 'confirmed', auth.uid(), 'agent', 'Agent took the open job');
  perform public.make_agent_earning(b.id, v_agent, v_price);
end $$;

-- "I can't make it": hand a confirmed job back so the coordinator can re-match it.
-- Raises an issue so the coordinator sees it at once.
create or replace function public.agent_withdraw_job(p_booking uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  b public.bookings%rowtype;
  v_agent uuid := public.my_agent_id();
begin
  perform set_config('hb.trusted', 'on', true);
  if coalesce(trim(p_reason), '') = '' then raise exception 'Please give a reason'; end if;
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null or b.agent_id is distinct from v_agent then raise exception 'Job not found'; end if;
  if b.status not in ('confirmed', 'on_the_way') then raise exception 'This job can no longer be handed back'; end if;

  update public.bookings set agent_id = null, status = 'requested' where id = b.id;
  update public.booking_offers set response = 'withdrawn', reason = p_reason
   where booking_id = b.id and agent_id = v_agent;
  update public.agent_earnings set status = 'cancelled'
   where booking_id = b.id and agent_id = v_agent and status = 'pending';
  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  values (b.id, b.status, 'requested', auth.uid(), 'agent', 'Agent withdrew: ' || p_reason);
  insert into public.issues (booking_id, raised_by, issue_type, description)
  values (b.id, auth.uid(), 'no_show', 'Agent handed the job back: ' || p_reason);
end $$;

-- ---------------------------------------------------------------------
-- 5. Who may call what
-- ---------------------------------------------------------------------
revoke execute on function public.task_commission_pct(int) from public, anon;
revoke execute on function public.booking_agent_price(uuid) from public, anon, authenticated;
revoke execute on function public.booking_in_agent_area(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.make_agent_earning(uuid, uuid, numeric) from public, anon, authenticated;
revoke execute on function public.agent_my_jobs() from public, anon;
revoke execute on function public.agent_open_jobs() from public, anon;
revoke execute on function public.agent_reply_offer(uuid, public.offer_response, numeric, text) from public, anon;
revoke execute on function public.agent_take_open_job(uuid) from public, anon;
revoke execute on function public.agent_withdraw_job(uuid, text) from public, anon;

grant execute on function public.task_commission_pct(int) to authenticated;
grant execute on function public.agent_my_jobs() to authenticated;
grant execute on function public.agent_open_jobs() to authenticated;
grant execute on function public.agent_reply_offer(uuid, public.offer_response, numeric, text) to authenticated;
grant execute on function public.agent_take_open_job(uuid) to authenticated;
grant execute on function public.agent_withdraw_job(uuid, text) to authenticated;
