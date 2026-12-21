-- Admin moves a booked job to another agent (Dec 2026).
-- For when the agent can't go any more (they told the team, or handed it back
-- too late). Works on jobs that are booked but not started (confirmed or on
-- the way). The old agent's pending earning is cancelled and a new one is made
-- for the new agent at the same agreed price, with the new agent's own
-- commission (their company's rate if they are Service Partner staff).
-- The customer sees the new agent on their job page straight away.

create or replace function public.admin_reassign(p_booking uuid, p_agent uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  b public.bookings%rowtype;
  a public.agents%rowtype;
  v_price numeric;
begin
  if not public.is_staff() then raise exception 'Only the team can move jobs'; end if;
  perform set_config('hb.trusted', 'on', true);
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null then raise exception 'Job not found'; end if;
  if b.status not in ('confirmed', 'on_the_way') then raise exception 'Only booked jobs that have not started can be moved'; end if;
  if b.agent_id = p_agent then return; end if;
  select * into a from public.agents where id = p_agent;
  if a.id is null or a.status in ('paused', 'removed') then raise exception 'Pick an active agent'; end if;

  select agreed_price into v_price from public.agent_earnings
   where booking_id = b.id and agent_id = b.agent_id and status = 'pending';
  v_price := coalesce(v_price, public.booking_agent_price(b.id));

  update public.agent_earnings set status = 'cancelled'
   where booking_id = b.id and agent_id = b.agent_id and status = 'pending';
  update public.bookings set agent_id = p_agent, partner_id = a.partner_id, status = 'confirmed' where id = b.id;
  perform public.make_agent_earning(b.id, p_agent, v_price);

  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  values (b.id, b.status, 'confirmed', auth.uid(), 'admin',
          'Moved by admin to ' || a.full_name || coalesce(': ' || nullif(trim(p_reason), ''), ''));
  perform set_config('hb.trusted', '', true);
end $$;

revoke execute on function public.admin_reassign(uuid, uuid, text) from public, anon;
grant execute on function public.admin_reassign(uuid, uuid, text) to authenticated;
