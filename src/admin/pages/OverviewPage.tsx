import { useNavigate } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  ClipboardList,
  Clock,
  MessageSquare,
  Package,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { PageHeader, DataTable, Th, Td } from '../components/AdminUI'
import { StatBlock, Alert, Spinner } from '../../components/ui/Layout'
import { OrderStatusPill, RequestStatusPill } from '../../components/ui/Pill'
import { Button } from '../../components/ui/Button'
import { requireClient, toAppError } from '../../lib/supabase'
import { fetchAudit } from '../lib/adminApi'
import { expireStaleOrders } from '../../lib/checkout'
import type { AuditEntry, OrderStatus, RequestStatus } from '../../types/domain'
import { formatPrice, formatDateTime, relativeTime } from '../../lib/format'

interface OrderRow {
  id: string
  order_code: string
  product_name: string
  quantity: number
  total_price: number
  buyer_name: string
  status: OrderStatus
  route_target: 'owner' | 'admin' | null
  expires_at: string
  created_at: string
}

interface RequestRow {
  id: string
  request_code: string
  title: string
  kind: 'from_zero' | 'modify'
  buyer_name: string
  status: RequestStatus
  quoted_price: number | null
  created_at: string
}

interface StockRow {
  name: string
  sku: string
  available_slots: number
  total_slots: number
  sold_slots: number
}

export function OverviewPage() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [requests, setRequests] = useState<RequestRow[]>([])
  const [stock, setStock] = useState<StockRow[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expiring, setExpiring] = useState(false)

  const load = useCallback(async () => {
    try {
      const client = requireClient()
      const [orderResult, requestResult, stockResult, auditRows] = await Promise.all([
        client
          .from('orders')
          .select('id, order_code, product_name, quantity, total_price, buyer_name, status, route_target, expires_at, created_at')
          .order('created_at', { ascending: false })
          .limit(60),
        client
          .from('custom_requests')
          .select('id, request_code, title, kind, buyer_name, status, quoted_price, created_at')
          .order('created_at', { ascending: false })
          .limit(40),
        client.from('product_catalog').select('name, sku, available_slots, total_slots, sold_slots').order('sort_order'),
        fetchAudit(12),
      ])
      if (orderResult.error) throw toAppError(orderResult.error)
      if (requestResult.error) throw toAppError(requestResult.error)
      if (stockResult.error) throw toAppError(stockResult.error)
      setOrders((orderResult.data ?? []) as OrderRow[])
      setRequests((requestResult.data ?? []) as RequestRow[])
      setStock((stockResult.data ?? []) as StockRow[])
      setAudit(auditRows)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const now = Date.now()
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)

  const monthOrders = orders.filter((order) => new Date(order.created_at).getTime() >= monthStart.getTime())
  const monthRevenue = monthOrders
    .filter((order) => order.status === 'paid' || order.status === 'delivered')
    .reduce((sum, order) => sum + order.total_price, 0)

  const pendingPayments = orders.filter((order) => order.status === 'payment_review')
  const toDeliver = orders.filter((order) => order.status === 'paid')
  const openRequests = requests.filter(
    (request) => request.status === 'submitted' || request.status === 'reviewing' || request.status === 'accepted',
  )
  const expiringSoon = orders.filter(
    (order) =>
      order.status === 'pending' && new Date(order.expires_at).getTime() - now < 30 * 60 * 1000 && new Date(order.expires_at).getTime() > now,
  )
  const lowStock = stock.filter((row) => row.available_slots > 0 && row.available_slots <= 3)

  const runExpiry = async () => {
    setExpiring(true)
    try {
      await expireStaleOrders()
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not expire orders.')
    } finally {
      setExpiring(false)
    }
  }

  if (loading) return <Spinner label="Loading dashboard" />

  return (
    <>
      <PageHeader
        title="Overview"
        description="Everything that needs a human: payments to check, orders to deliver, requests to quote."
        action={
          <>
            <Button variant="secondary" size="sm" icon={<RefreshCw className="size-3.5" />} onClick={() => void load()}>
              Refresh
            </Button>
            <Button size="sm" loading={expiring} icon={<Clock className="size-3.5" />} onClick={() => void runExpiry()}>
              Release expired
            </Button>
          </>
        }
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatBlock label="Revenue this month" value={formatPrice(monthRevenue)} hint={`${monthOrders.length} orders created`} tone="accent" />
        <StatBlock label="Payments to check" value={pendingPayments.length} hint="Receipts waiting for review" tone={pendingPayments.length > 0 ? 'warning' : 'default'} />
        <StatBlock label="Paid, not delivered" value={toDeliver.length} hint="Confirmed orders without delivery" tone={toDeliver.length > 0 ? 'warning' : 'default'} />
        <StatBlock label="Requests open" value={openRequests.length} hint="Submitted, reviewing, or accepted" />
      </div>

      {(pendingPayments.length > 0 || toDeliver.length > 0 || expiringSoon.length > 0) && (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <button
            type="button"
            onClick={() => navigate('/admin/orders?status=payment_review')}
            className="flex items-center gap-3 border border-amber/40 bg-amber/8 px-4 py-3 text-left"
          >
            <Wallet className="size-4 shrink-0 text-amber" />
            <span className="flex-1">
              <span className="block text-sm text-offwhite">{pendingPayments.length} payments waiting</span>
              <span className="block text-xs text-garage-400">Open the review queue</span>
            </span>
            <ArrowRight className="size-4 text-amber" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/orders?status=paid')}
            className="flex items-center gap-3 border border-garage-600 bg-garage-900 px-4 py-3 text-left"
          >
            <Package className="size-4 shrink-0 text-orange" />
            <span className="flex-1">
              <span className="block text-sm text-offwhite">{toDeliver.length} ready to deliver</span>
              <span className="block text-xs text-garage-400">Mark delivered after sending files</span>
            </span>
            <ArrowRight className="size-4 text-garage-400" />
          </button>
          <div className="flex items-center gap-3 border border-garage-600 bg-garage-900 px-4 py-3">
            <Clock className="size-4 shrink-0 text-signal-red" />
            <span className="flex-1">
              <span className="block text-sm text-offwhite">{expiringSoon.length} expiring soon</span>
              <span className="block text-xs text-garage-400">Payment window ends within 30 min</span>
            </span>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="label-eyebrow">Recent orders</p>
            <button type="button" onClick={() => navigate('/admin/orders')} className="text-xs text-amber hover:text-orange">
              All orders
            </button>
          </div>
          <DataTable>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Product</Th>
                <Th>Buyer</Th>
                <Th>Total</Th>
                <Th>Status</Th>
                <Th>Placed</Th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 10).map((order) => (
                <tr key={order.id} className="hover:bg-garage-900/60">
                  <Td className="font-mono text-[11px]">{order.order_code}</Td>
                  <Td>
                    {order.product_name}
                    <span className="block text-[10px] text-garage-500">×{order.quantity}</span>
                  </Td>
                  <Td className="text-xs">{order.buyer_name}</Td>
                  <Td className="whitespace-nowrap font-mono text-xs">{formatPrice(order.total_price)}</Td>
                  <Td>
                    <OrderStatusPill status={order.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-garage-400">{relativeTime(order.created_at)}</Td>
                </tr>
              ))}
              {orders.length === 0 ? (
                <tr>
                  <Td className="text-center text-garage-400">No orders yet.</Td>
                </tr>
              ) : null}
            </tbody>
          </DataTable>

          <div className="mb-2 mt-6 flex items-center justify-between">
            <p className="label-eyebrow">Open requests</p>
            <button type="button" onClick={() => navigate('/admin/requests')} className="text-xs text-amber hover:text-orange">
              All requests
            </button>
          </div>
          <DataTable>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Title</Th>
                <Th>Type</Th>
                <Th>Quote</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {openRequests.slice(0, 6).map((request) => (
                <tr key={request.id} className="hover:bg-garage-900/60">
                  <Td className="font-mono text-[11px]">{request.request_code}</Td>
                  <Td className="max-w-[220px] truncate">{request.title}</Td>
                  <Td className="text-xs text-garage-400">{request.kind === 'modify' ? 'Modify' : 'From zero'}</Td>
                  <Td className="font-mono text-xs">{request.quoted_price === null ? '—' : formatPrice(request.quoted_price)}</Td>
                  <Td>
                    <RequestStatusPill status={request.status} />
                  </Td>
                </tr>
              ))}
              {openRequests.length === 0 ? (
                <tr>
                  <Td className="text-center text-garage-400">No open requests.</Td>
                </tr>
              ) : null}
            </tbody>
          </DataTable>
        </div>

        <div className="space-y-5">
          <div>
            <p className="label-eyebrow mb-2">Low stock</p>
            <div className="border border-garage-700">
              {lowStock.length === 0 ? (
                <p className="px-3 py-4 text-xs text-garage-400">Every listing has more than three open slots.</p>
              ) : (
                lowStock.map((row) => (
                  <div key={row.sku} className="flex items-center justify-between border-b border-garage-800 px-3 py-2 last:border-0">
                    <div className="min-w-0">
                      <p className="truncate text-xs text-offwhite">{row.name}</p>
                      <p className="font-mono text-[10px] text-garage-500">{row.sku}</p>
                    </div>
                    <span className="font-mono text-xs text-amber">{row.available_slots} left</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <p className="label-eyebrow mb-2">Slot health</p>
            <div className="border border-garage-700">
              {stock.slice(0, 6).map((row) => {
                const pct = row.total_slots > 0 ? Math.round((row.sold_slots / row.total_slots) * 100) : 0
                return (
                  <div key={row.sku} className="border-b border-garage-800 px-3 py-2 last:border-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-garage-200">{row.name}</p>
                      <span className="font-mono text-[10px] text-garage-500">
                        {row.sold_slots}/{row.total_slots}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 bg-garage-800">
                      <div className="h-full bg-orange" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div>
            <p className="label-eyebrow mb-2">Audit trail</p>
            <div className="border border-garage-700">
              {audit.length === 0 ? (
                <p className="px-3 py-4 text-xs text-garage-400">No actions logged yet.</p>
              ) : (
                audit.map((entry) => (
                  <div key={entry.id} className="border-b border-garage-800 px-3 py-2 last:border-0">
                    <p className="text-xs text-garage-200">
                      <span className="font-mono text-[10px] text-orange">{entry.action}</span> · {entry.entity}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-garage-500">
                      {formatDateTime(entry.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" icon={<ClipboardList className="size-3.5" />} onClick={() => navigate('/admin/orders')}>
          Orders
        </Button>
        <Button variant="secondary" size="sm" icon={<MessageSquare className="size-3.5" />} onClick={() => navigate('/admin/requests')}>
          Requests
        </Button>
        <Button variant="secondary" size="sm" icon={<TrendingUp className="size-3.5" />} onClick={() => navigate('/admin/reports')}>
          Monthly report
        </Button>
      </div>
    </>
  )
}
