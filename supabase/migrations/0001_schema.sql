create extension if not exists "pgcrypto";

create type public.user_role as enum ('owner', 'admin');
create type public.product_category as enum ('samp_skins', 'tools', 'other');
create type public.order_status as enum ('pending', 'payment_review', 'paid', 'delivered', 'cancelled', 'expired');
create type public.duty_status as enum ('online', 'busy', 'offline');
create type public.request_kind as enum ('from_zero', 'modify');
create type public.request_status as enum ('submitted', 'reviewing', 'quoted', 'accepted', 'in_progress', 'delivered', 'declined', 'cancelled');
create type public.review_status as enum ('pending', 'published', 'hidden');
create type public.announcement_level as enum ('info', 'warning', 'success');
create type public.route_target as enum ('owner', 'admin');
create type public.slot_state as enum ('available', 'reserved', 'sold');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  phone text not null unique,
  display_name text not null,
  role public.user_role not null default 'admin',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_phone_digits check (phone ~ '^62[0-9]{8,13}$')
);

create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null default 'Sewalow Garage',
  tagline text not null default 'SA-MP skins, built in the garage',
  hero_headline text not null default 'Skins and tools for people who still play SA-MP.',
  hero_subheadline text not null default 'Hand-built character skins, modding tools, and custom commissions from two admins who have been in the scene for years.',
  about_short text not null default '',
  about_long text not null default '',
  owner_whatsapp text not null default '6282130262618',
  admin_whatsapp text not null default '628984918520',
  owner_name text not null default 'Owner',
  admin_name text not null default 'Admin',
  discord_url text not null default '',
  whatsapp_channel_url text not null default '',
  shop_open boolean not null default true,
  order_expiry_minutes integer not null default 120 check (order_expiry_minutes between 15 and 10080),
  payment_instructions text not null default '',
  terms_text text not null default '',
  privacy_text text not null default '',
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  slug text not null unique,
  name text not null,
  category public.product_category not null,
  price integer not null check (price >= 0),
  description text not null default '',
  specs jsonb not null default '{}'::jsonb,
  compatibility text not null default '',
  thumbnail_path text,
  images text[] not null default '{}',
  total_slots integer not null default 0 check (total_slots >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  is_best_seller boolean not null default false,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_category_idx on public.products (category, sort_order);
create index products_published_idx on public.products (is_published);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  product_id uuid not null references public.products (id) on delete restrict,
  product_name text not null,
  product_sku text not null,
  quantity integer not null check (quantity between 1 and 50),
  unit_price integer not null check (unit_price >= 0),
  total_price integer not null check (total_price >= 0),
  buyer_name text not null,
  buyer_whatsapp text not null,
  buyer_note text,
  status public.order_status not null default 'pending',
  payment_proof_path text,
  payment_reference text,
  payment_submitted_at timestamptz,
  assigned_admin_id uuid references public.profiles (id) on delete set null,
  route_target public.route_target,
  admin_note text,
  expires_at timestamptz not null,
  paid_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_status_idx on public.orders (status, expires_at);
create index orders_product_idx on public.orders (product_id);
create index orders_created_idx on public.orders (created_at desc);

create table public.product_slots (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  slot_number integer not null,
  state public.slot_state not null default 'available',
  order_id uuid references public.orders (id) on delete set null,
  sold_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id, slot_number)
);

create index product_slots_free_idx on public.product_slots (product_id, state);
create index product_slots_order_idx on public.product_slots (order_id);

create table public.component_catalog (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text not null,
  description text not null default '',
  kind public.request_kind not null,
  price integer not null default 0 check (price >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table public.custom_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique,
  ref_token uuid not null default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  kind public.request_kind not null,
  base_product_id uuid references public.products (id) on delete set null,
  base_product_name text,
  title text not null,
  description text not null,
  reference_files text[] not null default '{}',
  status public.request_status not null default 'submitted',
  estimated_days integer check (estimated_days is null or estimated_days between 1 and 180),
  quoted_price integer check (quoted_price is null or quoted_price >= 0),
  quote_note text,
  quoted_at timestamptz,
  quoted_by uuid references public.profiles (id) on delete set null,
  buyer_name text not null,
  buyer_whatsapp text not null,
  assigned_admin_id uuid references public.profiles (id) on delete set null,
  route_target public.route_target,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index custom_requests_status_idx on public.custom_requests (status, created_at desc);
create index custom_requests_buyer_idx on public.custom_requests (buyer_whatsapp);

create table public.request_components (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.custom_requests (id) on delete cascade,
  component_id uuid references public.component_catalog (id) on delete set null,
  label text not null,
  price integer not null check (price >= 0),
  quantity integer not null default 1 check (quantity between 1 and 20)
);

create index request_components_request_idx on public.request_components (request_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products (id) on delete set null,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  body text not null,
  status public.review_status not null default 'pending',
  is_featured boolean not null default false,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index reviews_status_idx on public.reviews (status, created_at desc);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 100,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  level public.announcement_level not null default 'info',
  is_published boolean not null default true,
  published_at timestamptz default now(),
  created_at timestamptz not null default now()
);

create table public.admin_duty (
  admin_id uuid primary key references public.profiles (id) on delete cascade,
  status public.duty_status not null default 'offline',
  note text,
  last_active_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  period text not null unique check (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  revenue integer not null default 0,
  order_count integer not null default 0,
  delivered_count integer not null default 0,
  cancelled_count integer not null default 0,
  request_count integer not null default 0,
  request_revenue integer not null default 0,
  best_sellers jsonb not null default '[]'::jsonb,
  storage_path text,
  purged_at timestamptz,
  generated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_phone text,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);

create table public.whatsapp_dispatch (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders (id) on delete cascade,
  request_id uuid references public.custom_requests (id) on delete cascade,
  target_role public.route_target not null,
  target_phone text not null,
  message text not null,
  channel text not null default 'whatsapp',
  delivered boolean not null default false,
  created_at timestamptz not null default now()
);

create index whatsapp_dispatch_created_idx on public.whatsapp_dispatch (created_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger products_touch before update on public.products
for each row execute function public.touch_updated_at();

create trigger custom_requests_touch before update on public.custom_requests
for each row execute function public.touch_updated_at();

create trigger faqs_touch before update on public.faqs
for each row execute function public.touch_updated_at();

create trigger profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

create trigger orders_touch before update on public.orders
for each row execute function public.touch_updated_at();

create or replace function public.seed_product_slots()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.product_slots (product_id, slot_number)
    select new.id, generate_series(1, new.total_slots);
  elsif new.total_slots > old.total_slots then
    insert into public.product_slots (product_id, slot_number)
    select new.id, generate_series(old.total_slots + 1, new.total_slots);
  elsif new.total_slots < old.total_slots then
    delete from public.product_slots
    where product_id = new.id
      and state = 'available'
      and slot_number > new.total_slots;
  end if;
  return new;
end;
$$;

create trigger products_seed_slots after insert or update of total_slots on public.products
for each row execute function public.seed_product_slots();
