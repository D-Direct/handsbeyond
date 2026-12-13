-- Lets admins fill in details for someone (admin site > Users > open a
-- person): create the agent or customer record for a login that doesn't
-- have one yet, and upload an agent's documents for them. Editing existing
-- records was already allowed for staff. Safe to run again.

drop policy if exists "Staff add agents" on public.agents;
create policy "Staff add agents" on public.agents for insert to authenticated
  with check (public.is_staff());

drop policy if exists "Staff add agent documents" on public.agent_documents;
create policy "Staff add agent documents" on public.agent_documents for insert to authenticated
  with check (public.is_staff());

drop policy if exists "Staff add customers" on public.customers;
create policy "Staff add customers" on public.customers for insert to authenticated
  with check (public.is_staff());
