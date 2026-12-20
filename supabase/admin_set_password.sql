-- Admin "Set a new password" (admin site > Users).
--
-- For the testing stage: lets an admin give a login a new password directly,
-- without a reset email (many test logins use made-up email addresses).
-- Later this can be replaced by the normal "email me a reset link" flow.
--
-- Rules:
--  * only an active admin can use it;
--  * it can't change another admin's or coordinator's password (only your own);
--  * at least 8 characters (the same minimum as the website);
--  * the email is marked as confirmed, so a test login with a made-up email
--    can sign in straight away;
--  * the login's other open sessions are signed out.
-- The password is stored only as a bcrypt hash, as Supabase Auth expects.

create or replace function public.admin_set_password(p_user uuid, p_password text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_role public.user_role;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can set a password';
  end if;
  if coalesce(length(p_password), 0) < 8 then
    raise exception 'The password must be at least 8 characters';
  end if;

  select role into v_role from public.profiles where id = p_user;
  if v_role is null then
    raise exception 'Login not found';
  end if;
  if v_role in ('admin', 'coordinator') and p_user <> auth.uid() then
    raise exception 'You can only set your own admin password here';
  end if;

  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         updated_at = now()
   where id = p_user;
  if not found then
    raise exception 'Login not found';
  end if;

  -- Sign the login out everywhere else (not the admin's own current session).
  if p_user <> auth.uid() then
    delete from auth.sessions where user_id = p_user;
  end if;
end;
$$;

revoke all on function public.admin_set_password(uuid, text) from public, anon;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
