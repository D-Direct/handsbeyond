-- Customer job page (website /account/job/?id=…): what the customer may see
-- and do on their own booking. Run once in Supabase (SQL editor). Safe to re-run.
--
-- Reads the customer already has through row-level security: bookings,
-- booking_offers, budget_requests, visit_reports, booking_photos, receipts,
-- booking_events, booking_status_history, booking_secrets (door code), reviews.
-- Cancel / confirm / dispute use set_booking_status (customers may set
-- cancelled, closed, disputed).

-- 1. The assigned agent's card. Customers can't read the agents table itself.
create or replace function public.customer_job_agent(p_booking uuid)
returns table (full_name text, languages text[], tier smallint, rating_avg numeric, rating_count int, member_since timestamptz)
language sql stable security definer set search_path = public as $$
  select a.full_name, a.languages, a.tier, a.rating_avg, a.rating_count, a.approved_at
    from public.bookings b
    join public.agents a on a.id = b.agent_id
   where b.id = p_booking and b.customer_id = public.my_customer_id()
$$;

-- 2. Accept or decline a price an agent suggested (counter offer or quote).
create or replace function public.customer_reply_price(p_offer uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  o public.booking_offers%rowtype;
  b public.bookings%rowtype;
  v_next public.booking_status;
begin
  perform set_config('hb.trusted', 'on', true);
  select * into o from public.booking_offers where id = p_offer for update;
  if o.id is null then raise exception 'Price not found'; end if;
  select * into b from public.bookings where id = o.booking_id for update;
  if b.customer_id is distinct from public.my_customer_id() then raise exception 'Price not found'; end if;
  if b.status <> 'awaiting_customer' then raise exception 'This request is no longer waiting for your answer'; end if;
  if o.response not in ('counter_offer', 'quote') or o.accepted_by_customer is not null then
    raise exception 'You have already answered this price';
  end if;

  if p_accept then
    update public.booking_offers set accepted_by_customer = true where id = p_offer;
    update public.booking_offers set response = 'withdrawn'
     where booking_id = b.id and id <> p_offer and response = 'waiting';
    update public.booking_offers set accepted_by_customer = false
     where booking_id = b.id and id <> p_offer and response in ('counter_offer', 'quote') and accepted_by_customer is null;
    update public.bookings set agent_id = o.agent_id, status = 'confirmed' where id = b.id;
    insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
    values (b.id, b.status, 'confirmed', auth.uid(), 'customer', 'Customer accepted the agent''s price');
    perform public.make_agent_earning(b.id, o.agent_id, o.proposed_amount);
  else
    update public.booking_offers set accepted_by_customer = false where id = p_offer;
    -- Other agents still deciding, or other prices to look at? Otherwise the team finds someone else.
    v_next := case
      when exists (select 1 from public.booking_offers x where x.booking_id = b.id and x.id <> p_offer
                     and x.response in ('counter_offer', 'quote') and x.accepted_by_customer is null) then 'awaiting_customer'
      when exists (select 1 from public.booking_offers x where x.booking_id = b.id and x.response = 'waiting') then 'offered'
      else 'requested' end;
    if v_next <> b.status then
      update public.bookings set status = v_next where id = b.id;
      insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
      values (b.id, b.status, v_next, auth.uid(), 'customer', 'Customer declined the agent''s price');
    end if;
  end if;
end $$;

-- 3. Approve or decline extra budget the agent asked for during the visit.
create or replace function public.customer_decide_budget(p_request uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  r public.budget_requests%rowtype;
begin
  select * into r from public.budget_requests where id = p_request for update;
  if r.id is null or not exists (select 1 from public.bookings b where b.id = r.booking_id and b.customer_id = public.my_customer_id()) then
    raise exception 'Request not found';
  end if;
  if r.status <> 'waiting' then raise exception 'You have already answered this request'; end if;
  update public.budget_requests
     set status = case when p_approve then 'approved'::public.request_status else 'declined'::public.request_status end,
         decided_at = now()
   where id = p_request;
end $$;

-- 4. Keep each agent's star rating up to date when a customer leaves a review.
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
    elsif (new.status, new.tier, new.rating_avg, new.rating_count, new.approved_at, new.approved_by, new.profile_id)
          is distinct from
          (old.status, old.tier, old.rating_avg, old.rating_count, old.approved_at, old.approved_by, old.profile_id) then
      raise exception 'Only staff can change an agent''s status, tier or rating';
    end if;
  end if;
  return new;
end $$;

create or replace function public.update_agent_rating() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('hb.trusted', 'on', true);
  update public.agents a
     set rating_avg = s.avg_stars, rating_count = s.n
    from (select round(avg(stars), 2) as avg_stars, count(*)::int as n
            from public.reviews where agent_id = new.agent_id) s
   where a.id = new.agent_id;
  perform set_config('hb.trusted', '', true);
  return new;
end $$;

drop trigger if exists update_agent_rating on public.reviews;
create trigger update_agent_rating after insert on public.reviews
  for each row execute function public.update_agent_rating();

revoke all on function public.customer_job_agent(uuid) from public, anon;
revoke all on function public.customer_reply_price(uuid, boolean) from public, anon;
revoke all on function public.customer_decide_budget(uuid, boolean) from public, anon;
grant execute on function public.customer_job_agent(uuid) to authenticated;
grant execute on function public.customer_reply_price(uuid, boolean) to authenticated;
grant execute on function public.customer_decide_budget(uuid, boolean) to authenticated;
