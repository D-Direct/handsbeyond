-- Service Partners, stage 2 (Dec 2026): partner managers accept or decline
-- jobs and pick which of their staff does each one, in the agent app.
-- Safe to run again. Needs service_partners.sql first.
--
-- How a job reaches a company: admin sends the offer to the company's
-- manager(s) (ordinary booking_offers rows). A manager declines with the
-- usual agent_reply_offer, or accepts with partner_accept_offer, naming the
-- staff member (or themselves). The job is then that staff member's, as for
-- any agent; the company is recorded on the job by booking_set_partner.

-- The company I manage (null if I'm not an active manager).
create or replace function public.my_partner_manager() returns uuid
language sql stable security definer set search_path = public as $$
  select a.partner_id
    from public.agents a
    join public.profiles p on p.id = a.profile_id and p.is_active
    join public.service_partners sp on sp.id = a.partner_id and sp.status = 'approved'
   where a.profile_id = auth.uid()
     and a.partner_role = 'manager'
     and a.status not in ('paused', 'removed')
$$;

-- My company's team (managers only).
create or replace function public.partner_team()
returns table (agent_id uuid, full_name text, phone text, partner_role text,
               status public.agent_status, available boolean, is_me boolean, open_jobs int)
language sql stable security definer set search_path = public as $$
  select a.id, a.full_name, a.phone, a.partner_role, a.status, a.available,
         a.profile_id = auth.uid(),
         (select count(*)::int from public.bookings b
           where b.agent_id = a.id and b.status in ('confirmed', 'on_the_way', 'in_progress'))
    from public.agents a
   where a.partner_id = public.my_partner_manager()
     and a.status not in ('paused', 'removed')
   order by a.partner_role desc, a.full_name
$$;

-- My company's jobs (managers only): no customer address or phone here.
create or replace function public.partner_jobs()
returns table (booking_id uuid, reference text, status public.booking_status,
               task_name_en text, task_name_si text, scheduled_start timestamptz,
               town_name text, district_name text, agent_id uuid, agent_name text)
language sql stable security definer set search_path = public as $$
  select b.id, b.reference, b.status, t.name_en, t.name_si, b.scheduled_start,
         tw.name_en, d.name_en, b.agent_id, a.full_name
    from public.bookings b
    join public.tasks t on t.id = b.task_id
    left join public.agents a on a.id = b.agent_id
    left join public.places p on p.id = b.place_id
    left join public.towns tw on tw.id = p.town_id
    left join public.districts d on d.id = coalesce(p.district_id, tw.district_id)
   where b.partner_id = public.my_partner_manager()
     and public.my_partner_manager() is not null
   order by b.scheduled_start desc
   limit 300
$$;

-- Is this agent an active member of my company?
create or replace function public.partner_staff_ok(p_staff uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.agents a
     where a.id = p_staff
       and a.partner_id = public.my_partner_manager()
       and a.status not in ('paused', 'removed'))
$$;

-- Manager accepts an offer and sends it to one of their staff (or themselves).
create or replace function public.partner_accept_offer(p_offer uuid, p_staff uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  o public.booking_offers%rowtype;
  b public.bookings%rowtype;
  v_me uuid := public.my_agent_id();
  v_price numeric;
  v_name text;
begin
  perform set_config('hb.trusted', 'on', true);
  if public.my_partner_manager() is null then raise exception 'Only a company manager can do this'; end if;
  if not public.partner_staff_ok(p_staff) then raise exception 'Pick someone from your team'; end if;
  select * into o from public.booking_offers where id = p_offer for update;
  if o.id is null or o.agent_id is distinct from v_me then raise exception 'Offer not found'; end if;
  if o.response <> 'waiting' then raise exception 'You have already replied to this offer'; end if;
  if o.reply_by is not null and o.reply_by < now() then raise exception 'The time to reply has passed'; end if;
  select * into b from public.bookings where id = o.booking_id for update;
  if b.agent_id is not null then raise exception 'This job has already been taken'; end if;
  if b.status not in ('requested', 'offered') then raise exception 'This job is no longer open'; end if;

  select full_name into v_name from public.agents where id = p_staff;
  update public.booking_offers set response = 'accepted', responded_at = now() where id = p_offer;
  v_price := public.booking_agent_price(b.id);
  update public.bookings set agent_id = p_staff, status = 'confirmed' where id = b.id;
  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  values (b.id, b.status, 'confirmed', auth.uid(), 'agent', 'Company manager accepted and assigned ' || v_name);
  update public.booking_offers set response = 'withdrawn'
   where booking_id = b.id and id <> p_offer and response = 'waiting';
  perform public.make_agent_earning(b.id, p_staff, v_price);
end $$;

-- Manager moves a confirmed (not yet started) job to another staff member.
create or replace function public.partner_reassign(p_booking uuid, p_staff uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  b public.bookings%rowtype;
  v_name text;
begin
  perform set_config('hb.trusted', 'on', true);
  if public.my_partner_manager() is null then raise exception 'Only a company manager can do this'; end if;
  if not public.partner_staff_ok(p_staff) then raise exception 'Pick someone from your team'; end if;
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null or b.partner_id is distinct from public.my_partner_manager() then raise exception 'Job not found'; end if;
  if b.status <> 'confirmed' then raise exception 'This job has already started, so it can''t be moved'; end if;
  if b.agent_id = p_staff then return; end if;
  select full_name into v_name from public.agents where id = p_staff;
  update public.agent_earnings set agent_id = p_staff
   where booking_id = b.id and agent_id = b.agent_id and status = 'pending';
  update public.bookings set agent_id = p_staff where id = b.id;
  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  values (b.id, b.status, b.status, auth.uid(), 'agent', 'Company manager moved the job to ' || v_name);
end $$;

revoke execute on function public.my_partner_manager() from public, anon;
revoke execute on function public.partner_team() from public, anon;
revoke execute on function public.partner_jobs() from public, anon;
revoke execute on function public.partner_staff_ok(uuid) from public, anon;
revoke execute on function public.partner_accept_offer(uuid, uuid) from public, anon;
revoke execute on function public.partner_reassign(uuid, uuid) from public, anon;
grant execute on function public.my_partner_manager() to authenticated;
grant execute on function public.partner_staff_ok(uuid) to authenticated;
grant execute on function public.partner_team() to authenticated;
grant execute on function public.partner_jobs() to authenticated;
grant execute on function public.partner_accept_offer(uuid, uuid) to authenticated;
grant execute on function public.partner_reassign(uuid, uuid) to authenticated;
