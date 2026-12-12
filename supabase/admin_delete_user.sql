-- Admin site > Users > "Delete completely", for dummy and test logins.
-- Removes the login and everything that belongs only to it: profile,
-- customer details, family & places, the customer's bookings (with their
-- history, offers and photos), and the agent record with its tasks, areas
-- and job offers. Safe to run again.
--
-- It refuses (and suggests "Turn off access" instead) when:
--   - the person calling it is not an admin,
--   - it is your own login, or another admin (change their type first),
--   - money is involved: a payment for the customer, or an earning or
--     payout for the agent,
--   - the agent has been given a booking (it belongs to a real customer).

create or replace function public.admin_delete_user(p_user uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_role public.user_role;
  v_customer uuid;
  v_agent uuid;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can delete a login';
  end if;
  if p_user = auth.uid() then
    raise exception 'You cannot delete your own login';
  end if;

  select role into v_role from public.profiles where id = p_user;
  if v_role is null then
    raise exception 'Login not found';
  end if;
  if v_role in ('admin', 'coordinator') then
    raise exception 'Change this login to Customer first, then delete it';
  end if;

  select id into v_customer from public.customers where profile_id = p_user;
  select id into v_agent from public.agents where profile_id = p_user;

  if v_customer is not null and exists (select 1 from public.payments where customer_id = v_customer) then
    raise exception 'This customer has payments, so it cannot be deleted. Turn off access instead.';
  end if;
  if v_agent is not null and (
       exists (select 1 from public.bookings where agent_id = v_agent)
    or exists (select 1 from public.agent_earnings where agent_id = v_agent)
    or exists (select 1 from public.payouts where agent_id = v_agent)) then
    raise exception 'This agent has been given jobs or earnings, so it cannot be deleted. Turn off access instead.';
  end if;

  -- The customer's bookings, and anything linked to them that would block the delete.
  if v_customer is not null then
    if exists (select 1 from public.payments p join public.bookings b on b.id = p.booking_id where b.customer_id = v_customer)
       or exists (select 1 from public.agent_earnings e join public.bookings b on b.id = e.booking_id where b.customer_id = v_customer and e.status = 'paid') then
      raise exception 'This customer has paid bookings, so it cannot be deleted. Turn off access instead.';
    end if;
    delete from public.agent_earnings  where booking_id in (select id from public.bookings where customer_id = v_customer);
    delete from public.issues          where booking_id in (select id from public.bookings where customer_id = v_customer);
    delete from public.agent_warnings  where booking_id in (select id from public.bookings where customer_id = v_customer);
    delete from public.notifications   where booking_id in (select id from public.bookings where customer_id = v_customer);
    delete from public.bookings        where customer_id = v_customer;
    delete from public.reviews         where customer_id = v_customer;
    delete from public.consents        where customer_id = v_customer;
    delete from public.contracts       where customer_id = v_customer;
  end if;

  -- The agent's job offers and other records.
  if v_agent is not null then
    delete from public.booking_offers  where agent_id = v_agent;
    delete from public.budget_requests where agent_id = v_agent;
    delete from public.receipts        where agent_id = v_agent;
    delete from public.booking_events  where agent_id = v_agent;
    delete from public.visit_reports   where agent_id = v_agent;
    delete from public.reviews         where agent_id = v_agent;
    delete from public.agent_warnings  where agent_id = v_agent;
  end if;

  -- Records elsewhere that only mention who did something keep the record, without the name.
  update public.agents                 set approved_by = null where approved_by = p_user;
  update public.agent_tasks            set approved_by = null where approved_by = p_user;
  update public.agent_documents        set checked_by  = null where checked_by  = p_user;
  update public.bookings               set created_by  = null where created_by  = p_user;
  update public.booking_status_history set changed_by  = null where changed_by  = p_user;
  update public.booking_photos         set uploaded_by = null where uploaded_by = p_user;
  update public.refunds                set approved_by = null where approved_by = p_user;
  update public.issues                 set raised_by   = null where raised_by   = p_user;
  update public.issues                 set resolved_by = null where resolved_by = p_user;
  update public.agent_warnings         set issued_by   = null where issued_by   = p_user;
  delete from public.notifications where profile_id = p_user;

  -- The login itself; profile, customer, family & places and agent records go with it.
  delete from auth.users where id = p_user;
end $$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;
