-- Google sign-in: someone who signs in with Google for the first time gets a
-- plain customer login (Google can't pass "role: agent" the way email sign-up
-- does). If they then choose "I want to work as an agent", the website calls
-- become_agent(), which turns that brand-new login into an agent applicant.
--
-- It only works for a login that is still a customer, has no customer details
-- and no agent row yet (so nobody can switch an existing account), and the
-- agent always starts as "applied": only the team can approve them.
-- Safe to run again.

-- Roles stay locked for everyone except an admin, and except inside
-- become_agent() for the one change it makes (customer -> agent).
create or replace function public.guard_profile() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.role is distinct from old.role or new.is_active is distinct from old.is_active)
     -- coalesce: outside become_agent() the setting is empty/null, which must count as "no".
     and not coalesce(current_setting('hb.become_agent', true) = old.id::text
              and old.role = 'customer' and new.role = 'agent'
              and new.is_active is not distinct from old.is_active, false) then
    raise exception 'Only an admin can change a role or block a login';
  end if;
  return new;
end $$;

create or replace function public.become_agent(p_full_name text, p_phone text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Please sign in first';
  end if;
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'Name and WhatsApp number are needed';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid and role = 'customer' and is_active) then
    raise exception 'This login can''t become an agent';
  end if;
  if exists (select 1 from public.customers where profile_id = v_uid)
     or exists (select 1 from public.agents where profile_id = v_uid) then
    raise exception 'This login already has an account';
  end if;

  perform set_config('hb.become_agent', v_uid::text, true);
  update public.profiles
     set role = 'agent', display_name = trim(p_full_name), phone = coalesce(phone, trim(p_phone))
   where id = v_uid;
  perform set_config('hb.become_agent', '', true);

  insert into public.agents (profile_id, full_name, phone, status)
  values (v_uid, trim(p_full_name), trim(p_phone), 'applied')
  returning id into v_id;
  return v_id;
end $$;

revoke all on function public.become_agent(text, text) from public, anon;
grant execute on function public.become_agent(text, text) to authenticated;
