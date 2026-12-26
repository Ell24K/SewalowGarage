create or replace function public.purge_archived_orders(p_period text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from timestamptz;
  v_to timestamptz;
  v_deleted integer;
  v_actor public.profiles;
begin
  if not public.is_owner() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_period !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then
    raise exception 'INVALID_PERIOD' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.monthly_reports r where r.period = p_period and r.storage_path is not null) then
    raise exception 'REPORT_NOT_ARCHIVED' using errcode = 'P0001';
  end if;

  v_from := (p_period || '-01T00:00:00Z')::timestamptz;
  v_to := v_from + interval '1 month';

  with removable as (
    select o.id
    from public.orders o
    where o.created_at >= v_from
      and o.created_at < v_to
      and o.status in ('delivered', 'cancelled', 'expired')
  ),
  cleared_slots as (
    update public.product_slots s
    set state = 'sold', order_id = null
    where s.order_id in (select id from removable)
      and s.state = 'sold'
    returning s.id
  )
  delete from public.orders o
  using removable r
  where o.id = r.id;

  get diagnostics v_deleted = row_count;

  update public.monthly_reports
  set purged_at = now()
  where period = p_period;

  select * into v_actor from public.profiles where id = auth.uid();

  insert into public.audit_log (actor_id, actor_phone, action, entity, entity_id, detail)
  values (auth.uid(), v_actor.phone, 'report.purge', 'monthly_reports', p_period,
    jsonb_build_object('period', p_period, 'orders_deleted', v_deleted));

  return v_deleted;
end;
$$;

revoke execute on function public.purge_archived_orders(text) from public, anon;
grant execute on function public.purge_archived_orders(text) to authenticated;
