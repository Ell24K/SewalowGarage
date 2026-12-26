-- Secure staff bootstrap SQL for Sewalow Garage (Owner & Admin accounts)
--
-- IMPORTANT:
-- Do NOT commit real passwords into this repository.
--
-- Step 1: In Supabase Dashboard -> Authentication -> Users -> Add User (Auto Confirm ON):
--   Owner email: 6282130262618@staff.sewalowgarage.com
--   Admin email: 628984918520@staff.sewalowgarage.com
--   (Set strong unique passwords directly in the Dashboard.)
--
--   Note: Staff sign-in converts the WhatsApp phone number to
--   `<digits>@staff.sewalowgarage.com` (see src/lib/phone.ts -> staffEmail()).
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
  where email = '6282130262618@staff.sewalowgarage.com'
  limit 1;

  if v_owner_id is null then
    raise exception 'Owner auth user not found for 6282130262618@staff.sewalowgarage.com. Create it in Authentication -> Users first.';
  end if;

  insert into public.profiles (id, phone, display_name, role, is_active)
  values (v_owner_id, '6282130262618', 'Owner', 'owner', true)
  on conflict (id) do update
    set phone = excluded.phone,
        role = 'owner',
        is_active = true;

  insert into public.admin_duty (admin_id, status, note, last_active_at)
  values (v_owner_id, 'offline', null, now())
  on conflict (admin_id) do nothing;

  select id into v_admin_id
  from auth.users
  where email = '628984918520@staff.sewalowgarage.com'
  limit 1;

  if v_admin_id is null then
    raise exception 'Admin auth user not found for 628984918520@staff.sewalowgarage.com. Create it in Authentication -> Users first.';
  end if;

  insert into public.profiles (id, phone, display_name, role, is_active)
  values (v_admin_id, '628984918520', 'Admin', 'admin', true)
  on conflict (id) do update
    set phone = excluded.phone,
        role = 'admin',
        is_active = true;

  insert into public.admin_duty (admin_id, status, note, last_active_at)
  values (v_admin_id, 'offline', null, now())
  on conflict (admin_id) do nothing;
end;
$$;
