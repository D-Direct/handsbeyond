-- Closes finished jobs by themselves 48 hours after the visit (Dec 2026).
-- A job marked "done" by the agent waits for the customer to confirm or say
-- something isn't right. If the customer does nothing for 48 hours, the job
-- closes: the agent's earning becomes payable and any held payment is released,
-- exactly as when the customer or admin closes it (see set_booking_status).
-- Jobs where the customer raised an issue (disputed) are never closed here.
-- Runs every hour with pg_cron.

create or replace function public.auto_close_done_jobs()
returns int language plpgsql security definer set search_path = public as $$
declare
  v_ids uuid[];
begin
  select coalesce(array_agg(id), '{}') into v_ids
    from public.bookings
   where status = 'done' and done_at is not null and done_at < now() - interval '48 hours';
  if cardinality(v_ids) = 0 then return 0; end if;

  perform set_config('hb.trusted', 'on', true);

  update public.bookings set status = 'closed', closed_at = now() where id = any(v_ids);

  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  select id, 'done', 'closed', null, 'system', 'Closed automatically 48 hours after the visit'
    from unnest(v_ids) as id;

  update public.agent_earnings set status = 'payable'
   where booking_id = any(v_ids) and status = 'pending';
  update public.payments set status = 'released', released_at = now()
   where booking_id = any(v_ids) and status = 'held';

  perform set_config('hb.trusted', '', true);
  return cardinality(v_ids);
end $$;

revoke execute on function public.auto_close_done_jobs() from public, anon, authenticated;

-- Every hour, at 5 past.
select cron.unschedule('auto-close-done-jobs') where exists (select 1 from cron.job where jobname = 'auto-close-done-jobs');
select cron.schedule('auto-close-done-jobs', '5 * * * *', 'select public.auto_close_done_jobs()');
