-- Booking status: agents may only move their OWN job, and never cancel it.
--
-- Before this, set_booking_status only checked can_see_booking(), which is
-- also true for an agent who was merely sent an offer (even one they
-- declined, or that went to another agent). Such an agent could cancel the
-- customer's booking or mark someone else's job "done".
-- Now an agent can only set on_the_way / in_progress / done, and only on a
-- booking assigned to them (bookings.agent_id). To give a job back they use
-- agent_withdraw_job ("I can't make it"), which tells the coordinator.
-- Customers and staff are unchanged. Safe to run again.

create or replace function public.set_booking_status(p_booking uuid, p_to public.booking_status, p_reason text default null)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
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
    else false end;
  if not ok then
    raise exception 'A booking cannot move from % to %', v_from, p_to;
  end if;

  -- Agents may only move their own (assigned) job through the visit steps.
  -- They cannot cancel: "I can't make it" (agent_withdraw_job) hands it back.
  if v_role = 'agent' then
    if v_agent is null or v_agent is distinct from public.my_agent_id() then
      raise exception 'Not allowed: this job is not assigned to you';
    end if;
    if p_to not in ('on_the_way', 'in_progress', 'done') then
      raise exception 'Agents cannot set status %', p_to;
    end if;
  end if;
  -- Customers may cancel, confirm (close) or dispute.
  if v_role = 'customer' and p_to not in ('cancelled', 'closed', 'disputed') then
    raise exception 'Customers cannot set status %', p_to;
  end if;

  update public.bookings
     set status = p_to,
         done_at = case when p_to = 'done' then now() else done_at end,
         closed_at = case when p_to = 'closed' then now() else closed_at end,
         cancelled_reason = case when p_to = 'cancelled' then p_reason else cancelled_reason end
   where id = p_booking;

  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  values (p_booking, v_from, p_to, auth.uid(), coalesce(v_role::text, 'system'), p_reason);

  -- Closing releases the agent's earning for the next payout.
  if p_to = 'closed' then
    update public.agent_earnings set status = 'payable'
     where booking_id = p_booking and status = 'pending';
    update public.payments set status = 'released', released_at = now()
     where booking_id = p_booking and status = 'held';
  elsif p_to = 'disputed' then
    update public.agent_earnings set status = 'on_hold'
     where booking_id = p_booking and status = 'pending';
  end if;
end $function$;
