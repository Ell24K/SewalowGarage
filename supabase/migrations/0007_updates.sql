-- Migration 0007: Username-based staff auth (Dika & Pierre), Roles with level jabatan,
-- Categories management, updated custom skin pricing (Fullped 20K, Modif/Part 5K),
-- and customer-uploaded skin support for modify requests.

-- 1. Update site_settings default names to Dika (Owner) and Pierre (Admin)
update public.site_settings
set owner_name = 'Dika',
    admin_name = 'Pierre',
    updated_at = now()
where id = 1;

-- 2. Staff profiles: add username, relax phone requirement (do not identify staff by phone)
alter table public.profiles
  add column if not exists username text;

alter table public.profiles
  drop constraint if exists profiles_phone_digits;

alter table public.profiles
  alter column phone drop not null;

update public.profiles
set username = case
  when role = 'owner' then coalesce(username, 'dika')
  else coalesce(username, 'admin')
end,
display_name = case
  when role = 'owner' then 'Dika'
  else 'Pierre'
end
where username is null;

create unique index if not exists profiles_username_idx on public.profiles (lower(username));

-- 3. Staff roles table with level jabatan (rank level)
create table if not exists public.staff_roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  level integer not null default 10 check (level between 1 and 1000),
  description text not null default '',
  can_manage_roles_categories boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.staff_roles (slug, name, level, description, can_manage_roles_categories) values
  ('owner', 'Owner', 100, 'Full access to workshop, roles, categories, and settings.', true),
  ('admin', 'Admin', 80, 'Manages orders, requests, products, roles, and categories.', true)
on conflict (slug) do update
  set level = excluded.level,
      can_manage_roles_categories = excluded.can_manage_roles_categories;

alter table public.staff_roles enable row level security;

drop policy if exists staff_roles_read on public.staff_roles;
create policy staff_roles_read on public.staff_roles
for select to anon, authenticated using (true);

drop policy if exists staff_roles_manage on public.staff_roles;
create policy staff_roles_manage on public.staff_roles
for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 4. Store categories table (manageable by Owner and Admin)
create table if not exists public.store_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  description text not null default '',
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.store_categories (slug, label, description, sort_order, is_active) values
  ('samp_skins', 'SA-MP Skins', 'Character skins, packs, and sets tested on live servers.', 10, true),
  ('tools', 'Tools', 'Utilities for texture packing, model checks, and server assets.', 20, true),
  ('other', 'Other Things', 'Branding, audits, and work that is not a skin or a tool.', 30, true)
on conflict (slug) do nothing;

alter table public.store_categories enable row level security;

drop policy if exists store_categories_read on public.store_categories;
create policy store_categories_read on public.store_categories
for select to anon, authenticated using (is_active or public.is_staff());

drop policy if exists store_categories_manage on public.store_categories;
create policy store_categories_manage on public.store_categories
for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 5. Allow products.category to hold custom category slugs
alter table public.products
  alter column category type text using category::text;

-- 6. Update component catalog to Rp 5.000 per modif / object / part
update public.component_catalog set price = 5000 where price <> 5000;

-- 7. Update create_custom_request:
--    - title is optional (auto-filled if blank)
--    - modify no longer requires a store base_product_id (customer uploads own skin image)
--    - from_zero (Fullped) starts at 20000 + 5000 per modif/object/part
create or replace function public.create_custom_request(
  p_kind public.request_kind,
  p_title text,
  p_description text,
  p_buyer_name text,
  p_buyer_whatsapp text,
  p_base_product_id uuid default null,
  p_components jsonb default '[]'::jsonb,
  p_files text[] default '{}'
)
returns table (
  request_id uuid,
  request_code text,
  tracking_token uuid,
  estimated_price integer,
  route_target public.route_target
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := btrim(coalesce(p_buyer_name, ''));
  v_phone text := regexp_replace(coalesce(p_buyer_whatsapp, ''), '[^0-9]', '', 'g');
  v_title text := btrim(coalesce(p_title, ''));
  v_settings public.site_settings;
  v_route public.route_target;
  v_code text;
  v_token uuid := gen_random_uuid();
  v_id uuid;
  v_base public.products;
  v_estimate integer := 0;
  v_item record;
  v_catalog public.component_catalog;
begin
  select * into v_settings from public.site_settings where id = 1;
  if v_settings.shop_open is not true then
    raise exception 'SHOP_CLOSED' using errcode = 'P0001';
  end if;
  if length(v_name) < 2 then
    raise exception 'INVALID_NAME' using errcode = 'P0001';
  end if;
  if v_phone = '' or v_phone !~ '^[0-9]{9,15}$' then
    raise exception 'INVALID_PHONE' using errcode = 'P0001';
  end if;
  if length(btrim(coalesce(p_description, ''))) < 10 then
    raise exception 'DESCRIPTION_TOO_SHORT' using errcode = 'P0001';
  end if;

  if v_title = '' then
    v_title := case
      when p_kind = 'from_zero' then 'Custom Skin Fullped'
      else 'Modify Existing Skin'
    end;
  end if;

  if p_kind = 'from_zero' then
    v_estimate := 20000;
  end if;

  if p_base_product_id is not null then
    select * into v_base from public.products where id = p_base_product_id and is_published;
  end if;

  if coalesce(array_length(p_files, 1), 0) > 6 then
    raise exception 'TOO_MANY_FILES' using errcode = 'P0001';
  end if;

  v_route := public.resolve_route();
  v_code := public.generate_code('REQ');

  insert into public.custom_requests (
    request_code, ref_token, user_id, kind, base_product_id, base_product_name,
    title, description, reference_files, status, buyer_name, buyer_whatsapp, route_target
  ) values (
    v_code, v_token, auth.uid(), p_kind, v_base.id, v_base.name,
    v_title, btrim(p_description), coalesce(p_files, '{}'), 'submitted', v_name, v_phone, v_route
  ) returning id into v_id;

  for v_item in
    select * from jsonb_to_recordset(coalesce(p_components, '[]'::jsonb)) as x(code text, quantity integer)
  loop
    select * into v_catalog from public.component_catalog
    where code = v_item.code and is_active and kind = p_kind;
    if v_catalog.id is not null then
      insert into public.request_components (request_id, component_id, label, price, quantity)
      values (v_id, v_catalog.id, v_catalog.label, 5000, greatest(1, least(coalesce(v_item.quantity, 1), 20)));
      v_estimate := v_estimate + 5000 * greatest(1, least(coalesce(v_item.quantity, 1), 20));
    elsif v_item.code = 'CUSTOM_MOD_PART' then
      insert into public.request_components (request_id, component_id, label, price, quantity)
      values (v_id, null, 'Modif / Object / Part', 5000, greatest(1, least(coalesce(v_item.quantity, 1), 20)));
      v_estimate := v_estimate + 5000 * greatest(1, least(coalesce(v_item.quantity, 1), 20));
    end if;
  end loop;

  insert into public.whatsapp_dispatch (request_id, target_role, target_phone, message, channel)
  values (
    v_id, v_route,
    case when v_route = 'owner' then v_settings.owner_whatsapp else v_settings.admin_whatsapp end,
    'New custom request ' || v_code, 'whatsapp'
  );

  return query select v_id, v_code, v_token, v_estimate, v_route;
end;
$$;
