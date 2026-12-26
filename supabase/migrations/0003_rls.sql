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
  if length(btrim(coalesce(p_title, ''))) < 3 then
    raise exception 'INVALID_TITLE' using errcode = 'P0001';
  end if;
  if length(btrim(coalesce(p_description, ''))) < 20 then
    raise exception 'DESCRIPTION_TOO_SHORT' using errcode = 'P0001';
  end if;

  if p_kind = 'modify' then
    if p_base_product_id is null then
      raise exception 'BASE_PRODUCT_REQUIRED' using errcode = 'P0001';
    end if;
    select * into v_base from public.products where id = p_base_product_id and is_published;
    if v_base.id is null then
      raise exception 'BASE_PRODUCT_REQUIRED' using errcode = 'P0001';
    end if;
    v_estimate := v_estimate + v_base.price;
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
    btrim(p_title), btrim(p_description), coalesce(p_files, '{}'), 'submitted', v_name, v_phone, v_route
  ) returning id into v_id;
  for v_item in
    select * from jsonb_to_recordset(coalesce(p_components, '[]'::jsonb)) as x(code text, quantity integer)
  loop
    select * into v_catalog from public.component_catalog
    where code = v_item.code and is_active and kind = p_kind;
    if v_catalog.id is not null then
      insert into public.request_components (request_id, component_id, label, price, quantity)
      values (v_id, v_catalog.id, v_catalog.label, v_catalog.price, greatest(1, least(coalesce(v_item.quantity, 1), 10)));
      v_estimate := v_estimate + v_catalog.price * greatest(1, least(coalesce(v_item.quantity, 1), 10));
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

create or replace function public.submit_review(
  p_product_id uuid,
  p_author_name text,
  p_rating integer,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if length(btrim(coalesce(p_author_name, ''))) < 2 then
    raise exception 'INVALID_NAME' using errcode = 'P0001';
  end if;
  if length(btrim(coalesce(p_body, ''))) < 10 then
    raise exception 'REVIEW_TOO_SHORT' using errcode = 'P0001';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'INVALID_RATING' using errcode = 'P0001';
  end if;
  if p_product_id is not null and not exists (select 1 from public.products where id = p_product_id) then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0001';
  end if;

  insert into public.reviews (product_id, author_name, rating, body, status)
  values (p_product_id, btrim(p_author_name), p_rating, btrim(p_body), 'pending')
  returning id into v_id;

  return v_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.products enable row level security;
alter table public.product_slots enable row level security;
alter table public.orders enable row level security;
alter table public.component_catalog enable row level security;
alter table public.custom_requests enable row level security;
alter table public.request_components enable row level security;
alter table public.reviews enable row level security;
alter table public.faqs enable row level security;
alter table public.announcements enable row level security;
alter table public.admin_duty enable row level security;
alter table public.monthly_reports enable row level security;
alter table public.audit_log enable row level security;
alter table public.whatsapp_dispatch enable row level security;

create policy profiles_self_read on public.profiles
for select to authenticated using (id = auth.uid() or public.is_staff());

create policy profiles_owner_write on public.profiles
for update to authenticated using (public.is_owner()) with check (public.is_owner());

create policy settings_public_read on public.site_settings
for select to anon, authenticated using (true);

create policy settings_staff_write on public.site_settings
for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy products_public_read on public.products
for select to anon, authenticated using (is_published or public.is_staff());

create policy products_staff_insert on public.products
for insert to authenticated with check (public.is_staff());

create policy products_staff_update on public.products
for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy products_owner_delete on public.products
for delete to authenticated using (public.is_owner());

create policy slots_public_read on public.product_slots
for select to anon, authenticated using (true);

create policy slots_staff_write on public.product_slots
for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy orders_staff_read on public.orders
for select to authenticated using (public.is_staff());

create policy orders_staff_update on public.orders
for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy orders_owner_delete on public.orders
for delete to authenticated using (public.is_owner());

create policy catalog_public_read on public.component_catalog
for select to anon, authenticated using (is_active or public.is_staff());

create policy catalog_staff_write on public.component_catalog
for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy requests_staff_read on public.custom_requests
for select to authenticated using (public.is_staff());

create policy requests_staff_update on public.custom_requests
for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy requests_owner_delete on public.custom_requests
for delete to authenticated using (public.is_owner());

create policy request_components_staff_read on public.request_components
for select to authenticated using (public.is_staff());

create policy reviews_public_read on public.reviews
for select to anon, authenticated using (status = 'published' or public.is_staff());

create policy reviews_staff_write on public.reviews
for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy faqs_public_read on public.faqs
for select to anon, authenticated using (is_published or public.is_staff());

create policy faqs_staff_write on public.faqs
for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy announcements_public_read on public.announcements
for select to anon, authenticated using (is_published or public.is_staff());

create policy announcements_staff_write on public.announcements
for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy duty_staff_read on public.admin_duty
for select to authenticated using (public.is_staff());

create policy duty_self_write on public.admin_duty
for all to authenticated using (admin_id = auth.uid()) with check (admin_id = auth.uid());

create policy reports_staff_read on public.monthly_reports
for select to authenticated using (public.is_staff());

create policy reports_owner_write on public.monthly_reports
for all to authenticated using (public.is_owner()) with check (public.is_owner());

create policy audit_staff_read on public.audit_log
for select to authenticated using (public.is_staff());

create policy audit_staff_insert on public.audit_log
for insert to authenticated with check (public.is_staff());

create policy dispatch_staff_read on public.whatsapp_dispatch
for select to authenticated using (public.is_staff());

create policy dispatch_staff_update on public.whatsapp_dispatch
for update to authenticated using (public.is_staff()) with check (public.is_staff());

create or replace view public.product_catalog
with (security_invoker = true) as
select
  p.*,
  coalesce(st.sold_slots, 0) as sold_slots,
  coalesce(st.reserved_slots, 0) as reserved_slots,
  coalesce(st.available_slots, 0) as available_slots,
  coalesce(sa.sales_count, 0) as sales_count,
  ra.rating_average,
  coalesce(ra.rating_count, 0) as rating_count
from public.products p
left join public.product_stock() st on st.product_id = p.id
left join public.product_sales() sa on sa.product_id = p.id
left join public.product_ratings() ra on ra.product_id = p.id;

grant select on public.product_catalog to anon, authenticated;

create or replace function public.public_duty_status()
returns table (
  role public.user_role,
  is_live boolean,
  note text,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select p.role,
    (d.status = 'online' and d.last_active_at > now() - interval '15 minutes'),
    d.note,
    d.updated_at
  from public.admin_duty d
  join public.profiles p on p.id = d.admin_id
  where p.is_active
  order by case p.role when 'owner' then 0 else 1 end;
$$;

grant execute on function public.public_duty_status() to anon, authenticated;
grant execute on function public.product_stock() to anon, authenticated;
grant execute on function public.product_sales() to anon, authenticated;
grant execute on function public.product_ratings() to anon, authenticated;
grant execute on function public.checkout_create_order(uuid, integer, text, text, text) to anon, authenticated;
grant execute on function public.checkout_attach_payment(text, text, text) to anon, authenticated;
grant execute on function public.create_custom_request(public.request_kind, text, text, text, text, uuid, jsonb, text[]) to anon, authenticated;
grant execute on function public.submit_review(uuid, text, integer, text) to anon, authenticated;
grant execute on function public.buyer_request_status(text, uuid) to anon, authenticated;
grant execute on function public.public_order_lookup(text) to anon, authenticated;
grant execute on function public.expire_stale_orders() to anon, authenticated;

revoke execute on function public.release_order_slots(uuid) from public, anon, authenticated;
revoke execute on function public.generate_code(text) from public, anon, authenticated;
revoke execute on function public.resolve_route() from public, anon;
revoke execute on function public.admin_set_order_status(uuid, public.order_status, text) from public, anon;
revoke execute on function public.admin_quote_request(uuid, integer, integer, text) from public, anon;
revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.is_owner() from public, anon;
revoke execute on function public.has_role(public.user_role) from public, anon;

grant execute on function public.resolve_route() to authenticated;
grant execute on function public.admin_set_order_status(uuid, public.order_status, text) to authenticated;
grant execute on function public.admin_quote_request(uuid, integer, integer, text) to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.has_role(public.user_role) to authenticated;
