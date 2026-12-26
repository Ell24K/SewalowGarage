import { requireClient, toAppError } from '../../lib/supabase'
import type { AuditEntry, MonthlyReport, OrderStatus, RequestStatus } from '../../types/domain'
import type { Json } from '../../types/database'

export async function logAudit(input: {
  action: string
  entity: string
  entityId?: string | null
  detail?: Record<string, unknown>
}): Promise<void> {
  const client = requireClient()
  const { data: auth } = await client.auth.getUser()
  if (!auth.user) return
  const { data: profile } = await client.from('profiles').select('phone').eq('id', auth.user.id).maybeSingle()
  await client.from('audit_log').insert({
    actor_id: auth.user.id,
    actor_phone: profile?.phone ?? null,
    action: input.action,
    entity: input.entity,
    entity_id: input.entityId ?? null,
    detail: (input.detail ?? {}) as Json,
  })
}

export async function setOrderStatus(orderId: string, status: OrderStatus, note?: string): Promise<void> {
  const client = requireClient()
  const { error } = await client.rpc('admin_set_order_status', {
    p_order_id: orderId,
    p_status: status,
    p_note: note ?? null,
  })
  if (error) throw toAppError(error)
}

export async function quoteRequest(
  requestId: string,
  price: number,
  days: number,
  note?: string,
): Promise<void> {
  const client = requireClient()
  const { error } = await client.rpc('admin_quote_request', {
    p_request_id: requestId,
    p_price: price,
    p_days: days,
    p_note: note ?? null,
  })
  if (error) throw toAppError(error)
}

export async function updateRequestStatus(
  requestId: string,
  status: RequestStatus,
  note?: string,
): Promise<void> {
  const client = requireClient()
  const { error } = await client
    .from('custom_requests')
    .update({
      status,
      admin_note: note?.trim() ? note.trim() : null,
    })
    .eq('id', requestId)
  if (error) throw toAppError(error)
}

export async function fetchAudit(limit = 30): Promise<AuditEntry[]> {
  const client = requireClient()
  const { data, error } = await client
    .from('audit_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw toAppError(error)
  return (data ?? []).map((row) => ({
    id: row.id,
    actorPhone: row.actor_phone,
    action: row.action,
    entity: row.entity,
    entityId: row.entity_id,
    detail: (row.detail ?? {}) as Record<string, unknown>,
    createdAt: row.created_at,
  }))
}

export async function fetchMonthlyReports(): Promise<MonthlyReport[]> {
  const client = requireClient()
  const { data, error } = await client
    .from('monthly_reports')
    .select('*')
    .order('period', { ascending: false })
  if (error) throw toAppError(error)
  return (data ?? []).map((row) => ({
    period: row.period,
    revenue: row.revenue,
    orderCount: row.order_count,
    deliveredCount: row.delivered_count,
    cancelledCount: row.cancelled_count,
    requestCount: row.request_count,
    requestRevenue: row.request_revenue,
    averageOrder: row.order_count > 0 ? Math.round(row.revenue / row.order_count) : 0,
    bestSellers: Array.isArray(row.best_sellers)
      ? (row.best_sellers as Array<{ name: string; sku: string; quantity: number; revenue: number }>)
      : [],
    storagePath: row.storage_path,
    createdAt: row.created_at,
  }))
}
