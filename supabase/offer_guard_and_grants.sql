-- Tidy-up (Dec 2026). Safe to run again.
--
-- 1. Offers: agents may no longer edit their offer rows directly. Every
--    agent action already goes through agent_reply_offer / agent_take_open_job
--    / agent_withdraw_job, which set hb.trusted and check the price limits.
--    Before this, an agent could skip those checks (e.g. set a price above the
--    task's maximum) by updating the row through the API.
create or replace function public.guard_offer()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if coalesce(current_setting('hb.trusted', true), '') = 'on' then
    return new;
  end if;
  if auth.uid() is not null and not public.is_staff() then
    raise exception 'Please reply to offers from the agent app';
  end if;
  return new;
end $function$;

-- 2. Functions signed-out visitors don't need. Trigger functions run without
--    the caller needing EXECUTE, and can't be called through the API anyway.
--    is_staff, my_agent_id and my_customer_id stay callable: the public
--    task/review read rules use them, so revoking would break the website.
revoke execute on function public.notify_booking()       from public, anon, authenticated;
revoke execute on function public.notify_budget()        from public, anon, authenticated;
revoke execute on function public.notify_offer()         from public, anon, authenticated;
revoke execute on function public.notify_report()        from public, anon, authenticated;
revoke execute on function public.place_set_area()       from public, anon, authenticated;
revoke execute on function public.update_agent_rating()  from public, anon, authenticated;
revoke execute on function public.can_see_booking(uuid)  from public, anon;
revoke execute on function public.current_role_name()    from public, anon;
revoke execute on function public.is_admin()             from public, anon;

-- 3. Fixed search path for the distance helper.
alter function public.hb_km(numeric, numeric, numeric, numeric) set search_path = public;
