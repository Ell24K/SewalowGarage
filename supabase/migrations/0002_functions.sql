create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active = true and p.role in ('owner', 'admin')
  );
$$;

create or replace function public.has_role(target public.user_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active = true and p.role = target
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role('owner');
$$;

create or replace function public.product_stock()
returns table (
  product_id uuid,
  sold_slots bigint,
  reserved_slots bigint,
  available_slots bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    coalesce(count(s.id) filter (where s.state = 'sold'), 0),
    coalesce(count(s.id) filter (where s.state = 'reserved'), 0),
    coalesce(count(s.id) filter (where s.state = 'available'), 0)
  from public.products p
  left join public.product_slots s on s.product_id = p.id
  group by p.id;
$$;

create or replace function public.product_sales()
returns table (
  product_id uuid,
  sales_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select o.product_id, coalesce(sum(o.quantity), 0)
  from public.orders o
  where o.status in ('paid', 'delivered')
  group by o.product_id;
$$;

create or replace function public.product_ratings()
returns table (
  product_id uuid,
  rating_average numeric,
  rating_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select r.product_id, round(avg(r.rating)::numeric, 2), count(*)
  from public.reviews r
  where r.status = 'published' and r.product_id is not null
  group by r.product_id;
$$;

create or replace function public.generate_code(prefix text)
returns text
language plpgsql
volatile
set search_path = public, extensions
as $$
declare
  stamp text;
  suffix text;
begin
  stamp := to_char(now() at time zone 'utc', 'YYMMDD');
  suffix := upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 5));
  return prefix || '-' || stamp || '-' || suffix;
end;
$$;

create or replace function public.resolve_route()
returns public.route_target
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  owner_online boolean;
begin
  select exists (
    select 1
    from public.admin_duty d
    join public.profiles p on p.id = d.admin_id
    where p.role = 'owner' and p.is_active and d.status = 'online'
      and d.last_active_at > now() - interval '15 minutes'
  ) into owner_online;

  if owner_online then
    return 'owner';
  end if;

  if exists (
    select 1
    from public.admin_duty d
    join public.profiles p on p.id = d.admin_id
    where p.role = 'admin' and p.is_active and d.status = 'online'
      and d.last_active_at > now() - interval '15 minutes'
  ) then
    return 'admin';
  end if;

  return 'owner';
end;
$$;

create or replace function public.release_order_slots(target_order uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.product_slots
  set state = 'available', order_id = null, sold_at = null
  where order_id = target_order and state = 'reserved';
end;
$$;

create or replace function public.expire_stale_orders()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  expired_count integer;
begin
  with stale as (
    update public.orders
    set status = 'expired'
    where status = 'pending' and expires_at <= now()
    returning id
  ),
  released as (
    update public.product_slots s
    set state = 'available', order_id = null, sold_at = null
    where s.state = 'reserved' and s.order_id in (select id from stale)
    returning s.id
  )
  select count(*) into expired_count from stale;

  return coalesce(expired_count, 0);
end;
$$;

create or replace function public.checkout_create_order(
  p_product_id uuid,
  p_quantity integer,
  p_buyer_name text,
  p_buyer_whatsapp text,
  p_buyer_note text default null
)
returns table (
  order_id uuid,
  order_code text,
  total_price integer,
  expires_at timestamptz,
  route_target public.route_target
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product public.products;
  v_name text := btrim(coalesce(p_buyer_name, ''));
  v_phone text := regexp_replace(coalesce(p_buyer_whatsapp, ''), '[^0-9]', '', 'g');
  v_quantity integer := greatest(1, least(coalesce(p_quantity, 1), 50));
  v_settings public.site_settings;
  v_route public.route_target;
  v_code text;
  v_order_id uuid;
  v_expiry timestamptz;
  v_slots uuid[];
  v_available integer;
begin
  if not exists (select 1 from public.product_stock() s where s.product_id = p_product_id and s.available_slots >= v_quantity) then
    raise exception 'PRODUCT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  select * into v_product from public.products where id = p_product_id and is_published for update;
  if v_product.id is null then
    raise exception 'PRODUCT_UNAVAILABLE' using errcode = 'P0001';
  end if;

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

  select coalesce(array_agg(slot_id), '{}')
  into v_slots
  from (
    select s.id as slot_id
    from public.product_slots s
    where s.product_id = p_product_id and s.state = 'available'
    order by s.slot_number
    limit v_quantity
    for update skip locked
  ) picked;

  v_available := coalesce(array_length(v_slots, 1), 0);
  if v_available < v_quantity then
    raise exception 'INSUFFICIENT_SLOTS' using errcode = 'P0001';
  end if;

  v_route := public.resolve_route();
  v_code := public.generate_code('SG');
  v_expiry := now() + make_interval(mins => coalesce(v_settings.order_expiry_minutes, 120));

  insert into public.orders (
    order_code, user_id, product_id, product_name, product_sku, quantity,
    unit_price, total_price, buyer_name, buyer_whatsapp, buyer_note,
    status, route_target, expires_at
  ) values (
    v_code, auth.uid(), v_product.id, v_product.name, v_product.sku, v_quantity,
    v_product.price, v_product.price * v_quantity, v_name, v_phone, nullif(btrim(coalesce(p_buyer_note, '')), ''),
    'pending', v_route, v_expiry
  ) returning id into v_order_id;

  update public.product_slots
  set state = 'reserved', order_id = v_order_id
  where id = any (v_slots);

  insert into public.whatsapp_dispatch (order_id, target_role, target_phone, message, channel)
  values (
    v_order_id, v_route,
    case when v_route = 'owner' then v_settings.owner_whatsapp else v_settings.admin_whatsapp end,
    'New order ' || v_code, 'whatsapp'
  );

  return query select v_order_id, v_code, v_product.price * v_quantity, v_expiry, v_route;
end;
$$;

create or replace function public.checkout_attach_payment(
  p_order_code text,
  p_proof_path text,
  p_reference text default null
)
returns public.order_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  perform public.expire_stale_orders();

  if nullif(btrim(coalesce(p_proof_path, '')), '') is null then
    raise exception 'INVALID_PROOF' using errcode = 'P0001';
  end if;

  select * into v_order from public.orders where order_code = upper(btrim(p_order_code));
  if v_order.id is null then
    raise exception 'ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_order.status = 'expired' or v_order.expires_at <= now() then
    perform public.release_order_slots(v_order.id);
    update public.orders set status = 'expired' where id = v_order.id and status = 'pending';
    raise exception 'ORDER_EXPIRED' using errcode = 'P0001';
  end if;
  if v_order.status not in ('pending', 'payment_review') then
    raise exception 'ORDER_LOCKED' using errcode = 'P0001';
  end if;

  update public.orders
  set payment_proof_path = p_proof_path,
      payment_reference = nullif(btrim(coalesce(p_reference, '')), ''),
      payment_submitted_at = now(),
      status = 'payment_review'
  where id = v_order.id;

  return 'payment_review';
end;
$$;

create or replace function public.admin_set_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_actor public.profiles;
  v_previous public.order_status;
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_actor from public.profiles where id = auth.uid();
  select * into v_order from public.orders where id = p_order_id for update;
  if v_order.id is null then
    raise exception 'ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;

  v_previous := v_order.status;

  if v_order.status = 'delivered' and p_status <> 'delivered' then
    raise exception 'DELIVERED_ORDERS_ARE_FINAL' using errcode = 'P0001';
  end if;

  if p_status in ('paid', 'delivered') then
    update public.product_slots
    set state = 'sold', sold_at = coalesce(sold_at, now())
    where order_id = v_order.id and state = 'reserved';
  end if;

  if p_status in ('cancelled', 'expired') then
    perform public.release_order_slots(v_order.id);
  end if;

  update public.orders
  set status = p_status,
      admin_note = coalesce(nullif(btrim(coalesce(p_note, '')), ''), admin_note),
      assigned_admin_id = coalesce(assigned_admin_id, auth.uid()),
      paid_at = case when p_status in ('paid', 'delivered') then coalesce(paid_at, now()) else paid_at end,
      delivered_at = case when p_status = 'delivered' then coalesce(delivered_at, now()) else delivered_at end
  where id = v_order.id
  returning * into v_order;

  insert into public.audit_log (actor_id, actor_phone, action, entity, entity_id, detail)
  values (auth.uid(), v_actor.phone, 'order.status', 'orders', v_order.id::text,
    jsonb_build_object('from', v_previous, 'to', p_status));

  return v_order;
end;
$$;

create or replace function public.admin_quote_request(
  p_request_id uuid,
  p_price integer,
  p_days integer,
  p_note text default null
)
returns public.custom_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.custom_requests;
  v_actor public.profiles;
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_price < 0 then
    raise exception 'INVALID_PRICE' using errcode = 'P0001';
  end if;

  select * into v_actor from public.profiles where id = auth.uid();
  update public.custom_requests
  set quoted_price = p_price,
      estimated_days = greatest(1, least(coalesce(p_days, 7), 180)),
      quote_note = nullif(btrim(coalesce(p_note, '')), ''),
      quoted_at = now(),
      quoted_by = auth.uid(),
      status = 'quoted',
      assigned_admin_id = coalesce(assigned_admin_id, auth.uid())
  where id = p_request_id
  returning * into v_request;

  if v_request.id is null then
    raise exception 'REQUEST_NOT_FOUND' using errcode = 'P0001';
  end if;

  insert into public.audit_log (actor_id, actor_phone, action, entity, entity_id, detail)
  values (auth.uid(), v_actor.phone, 'request.quote', 'custom_requests', v_request.id::text,
    jsonb_build_object('price', p_price, 'days', p_days));

  return v_request;
end;
$$;

create or replace function public.public_order_lookup(p_order_code text)
returns table (
  order_code text,
  product_name text,
  product_sku text,
  quantity integer,
  total_price integer,
  buyer_name text,
  status public.order_status,
  has_proof boolean,
  route_target public.route_target,
  expires_at timestamptz,
  paid_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select o.order_code, o.product_name, o.product_sku, o.quantity, o.total_price,
    split_part(o.buyer_name, ' ', 1),
    o.status,
    (o.payment_proof_path is not null),
    o.route_target, o.expires_at, o.paid_at, o.delivered_at, o.created_at
  from public.orders o
  where o.order_code = upper(btrim(p_order_code))
  limit 1;
$$;

grant execute on function public.public_order_lookup(text) to anon, authenticated;

create or replace function public.buyer_request_status(
  p_request_code text,
  p_token uuid
)
returns table (
  request_code text,
  title text,
  status public.request_status,
  estimated_days integer,
  quoted_price integer,
  quote_note text,
  components jsonb,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  select r.request_code, r.title, r.status, r.estimated_days, r.quoted_price, r.quote_note,
    coalesce((
      select jsonb_agg(jsonb_build_object('label', c.label, 'price', c.price, 'quantity', c.quantity) order by c.id)
      from public.request_components c where c.request_id = r.id
    ), '[]'::jsonb),
    r.updated_at
  from public.custom_requests r
  where r.request_code = upper(btrim(p_request_code)) and r.ref_token = p_token;
end;
$$;
