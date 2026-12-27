-- Secure staff bootstrap SQL for Sewalow Garage (Owner: Dika & Admin: Pierre)
--
-- IMPORTANT:
-- Do NOT commit real passwords into this repository.
-- Staff sign-in uses username (converted to `<username>@staff.sewalowgarage.com`), NOT phone numbers.
--
-- Step 1: In Supabase Dashboard -> Authentication -> Users -> Add User (Auto Confirm ON):
--   Owner email (username: dika):  dika@staff.sewalowgarage.com
--   Admin email (username: admin): admin@staff.sewalowgarage.com
--   (Set strong unique passwords directly in the Dashboard.)
--
-- Step 2: Run this script in Supabase Dashboard -> SQL Editor.
-- It is idempotent and links profiles + duty rows to existing auth.users records.

do $$
declare
  v_owner_id uuid;
  v_admin_id uuid;
begin
  select id into v_owner_id
  from auth.users
  where email = 'dika@staff.sewalowgarage.com'
  limit 1;

  if v_owner_id is not null then
    insert into public.profiles (id, username, display_name, role, is_active)
    values (v_owner_id, 'dika', 'Dika', 'owner', true)
    on conflict (id) do update
      set username = excluded.username,
          display_name = 'Dika',
          role = 'owner',
          is_active = true;

    insert into public.admin_duty (admin_id, status, note, last_active_at)
    values (v_owner_id, 'offline', null, now())
    on conflict (admin_id) do nothing;
  end if;

  select id into v_admin_id
  from auth.users
  where email = 'admin@staff.sewalowgarage.com'
  limit 1;

  if v_admin_id is not null then
    insert into public.profiles (id, username, display_name, role, is_active)
    values (v_admin_id, 'admin', 'Pierre', 'admin', true)
    on conflict (id) do update
      set username = excluded.username,
          display_name = 'Pierre',
          role = 'admin',
          is_active = true;

    insert into public.admin_duty (admin_id, status, note, last_active_at)
    values (v_admin_id, 'offline', null, now())
    on conflict (admin_id) do nothing;
  end if;
end;
$$;
