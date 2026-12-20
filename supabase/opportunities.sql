-- "Not available yet" requests (team review item 2, step 1, Dec 2026).
-- Safe to run again.
--
-- Requests are always taken. When no agent or Service Partner covers the
-- town and task, admin marks the request "Not available yet" (the existing
-- no_agent_found status, which already notifies the customer) and it shows
-- in admin as an Opportunity for the team to follow up personally.
-- The team records the follow-up here, and can still send the job to an
-- agent later if one becomes available.

alter table public.bookings add column if not exists follow_up_status text
  check (follow_up_status is null or follow_up_status in ('open', 'contacted', 'served_later', 'not_possible'));
alter table public.bookings add column if not exists follow_up_note text;

-- Allow an Opportunity to go back to "needs an agent" (requested) or be
-- cancelled. Everything else is unchanged from booking_status_guard.sql.
create or replace function public.set_booking_status(p_booking uuid, p_to public.booking_status, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_from public.booking_status;
  v_agent uuid;
  v_role public.user_role := public.current_role_name();
  ok boolean;
begin
  select status, agent_id into v_from, v_agent from public.bookings where id = p_booking for update;
  if v_from is null then raise exception 'Booking not found'; end if;
  if not public.can_see_booking(p_booking) then raise exception 'Not allowed'; end if;

  ok := case v_from
    when 'requested'         then p_to in ('offered', 'confirmed', 'cancelled', 'no_agent_found')
    when 'offered'           then p_to in ('awaiting_customer', 'confirmed', 'cancelled', 'no_agent_found', 'requested')
    when 'awaiting_customer' then p_to in ('confirmed', 'offered', 'cancelled')
    when 'confirmed'         then p_to in ('on_the_way', 'in_progress', 'cancelled', 'offered')
    when 'on_the_way'        then p_to in ('in_progress', 'cancelled')
    when 'in_progress'       then p_to in ('done')
    when 'done'              then p_to in ('closed', 'disputed')
    when 'disputed'          then p_to in ('closed', 'cancelled')
    when 'no_agent_found'    then p_to in ('requested', 'cancelled')
    else false end;
  if not ok then
    raise exception 'A booking cannot move from % to %', v_from, p_to;
  end if;

  if v_role = 'agent' then
    if v_agent is null or v_agent is distinct from public.my_agent_id() then
      raise exception 'Not allowed: this job is not assigned to you';
    end if;
    if p_to not in ('on_the_way', 'in_progress', 'done') then
      raise exception 'Agents cannot set status %', p_to;
    end if;
  end if;
  if v_role = 'customer' and p_to not in ('cancelled', 'closed', 'disputed') then
    raise exception 'Customers cannot set status %', p_to;
  end if;

  update public.bookings
     set status = p_to,
         done_at = case when p_to = 'done' then now() else done_at end,
         closed_at = case when p_to = 'closed' then now() else closed_at end,
         cancelled_reason = case when p_to = 'cancelled' then p_reason else cancelled_reason end,
         follow_up_status = case when p_to = 'no_agent_found' then coalesce(follow_up_status, 'open') else follow_up_status end
   where id = p_booking;

  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  values (p_booking, v_from, p_to, auth.uid(), coalesce(v_role::text, 'system'), p_reason);

  if p_to = 'closed' then
    update public.agent_earnings set status = 'payable'
     where booking_id = p_booking and status = 'pending';
    update public.payments set status = 'released', released_at = now()
     where booking_id = p_booking and status = 'held';
  elsif p_to = 'disputed' then
    update public.agent_earnings set status = 'on_hold'
     where booking_id = p_booking and status = 'pending';
  end if;
end $$;
