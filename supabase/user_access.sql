-- Turning off a login's access in the admin site (profiles.is_active = false)
-- must block customers and agents too, not only staff. Customer and agent
-- access rules and job functions all go through these two helpers, so a
-- login whose access is off no longer counts as anyone's customer or agent.
-- Safe to run again.

create or replace function public.my_customer_id() returns uuid
language sql stable security definer set search_path = public as $$
  select c.id from public.customers c
    join public.profiles p on p.id = c.profile_id and p.is_active
   where c.profile_id = auth.uid()
$$;

create or replace function public.my_agent_id() returns uuid
language sql stable security definer set search_path = public as $$
  select a.id from public.agents a
    join public.profiles p on p.id = a.profile_id and p.is_active
   where a.profile_id = auth.uid()
$$;
