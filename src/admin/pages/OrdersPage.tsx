import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Clock, Download, ExternalLink, Search, X } from 'lucide-react'
import { PageHeader, DataTable, Th, Td } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { OrderStatusPill } from '../../components/ui/Pill'
import { Button } from '../../components/ui/Button'
import { Select, TextArea, TextInput } from '../../components/ui/Field'
import { requireClient, toAppError } from '../../lib/supabase'
import { setOrderStatus } from '../lib/adminApi'
import { PROOF_BUCKET, signedUrl } from '../../lib/storage'
import type { OrderStatus } from '../../types/domain'
import { countdown, formatDateTime, formatPrice, relativeTime } from '../../lib/format'
import { displayPhone } from '../../lib/phone'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

interface OrderRow {
  id: string
  order_code: string
  product_name: string
  product_sku: string
  quantity: number
  total_price: number
  buyer_name: string
  buyer_whatsapp: string
  buyer_note: string | null
  status: OrderStatus
  payment_proof_path: string | null
  payment_reference: string | null
  payment_submitted_at: string | null
  route_target: 'owner' | 'admin' | null
  assigned_admin_id: string | null
  admin_note: string | null
  expires_at: string
  paid_at: string | null
  delivered_at: string | null
  created_at: string
}

const statusOptions: Array<{ value: OrderStatus; label: string }> = [
  { value: 'pending', label: 'Awaiting payment' },
  { value: 'payment_review', label: 'Payment review' },
  { value: 'paid', label: 'Paid' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
]

const selectableTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ['cancelled', 'paid', 'expired'],
  payment_review: ['paid', 'cancelled', 'expired'],
  paid: ['delivered', 'cancelled'],
  delivered: ['delivered'],
  cancelled: [],
  expired: [],
}

export function OrdersPage() {
  const { profile } = useAuth()
  const { notify } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const statusParam = searchParams.get('status') ?? 'all'
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [active, setActive] = useState<OrderRow | null>(null)
  const [note, setNote] = useState('')
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const [proofLoading, setProofLoading] = useState(false)
  const [proofError, setProofError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const client = requireClient()
      const { data, error: queryError } = await client
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300)
      if (queryError) throw toAppError(queryError)
      setOrders((data ?? []) as OrderRow[])
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load orders.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length }
    for (const order of orders) map[order.status] = (map[order.status] ?? 0) + 1
    return map
  }, [orders])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return orders.filter((order) => {
      const statusMatch = statusParam === 'all' || order.status === statusParam
      const termMatch =
        !term ||
        order.order_code.toLowerCase().includes(term) ||
        order.buyer_name.toLowerCase().includes(term) ||
        order.buyer_whatsapp.includes(term) ||
        order.product_name.toLowerCase().includes(term)
      return statusMatch && termMatch
    })
  }, [orders, statusParam, query])

  const openDetail = async (order: OrderRow) => {
    setActive(order)
    setNote(order.admin_note ?? '')
    setProofUrl(null)
    setProofError(null)
    if (!order.payment_proof_path) return
    setProofLoading(true)
    try {
      const url = await signedUrl(PROOF_BUCKET, order.payment_proof_path, 600)
      setProofUrl(url)
    } catch (cause) {
      setProofError(cause instanceof Error ? cause.message : 'Could not open the receipt.')
    } finally {
      setProofLoading(false)
    }
  }

  const updateStatus = async (order: OrderRow, status: OrderStatus) => {
    setBusyId(order.id)
    try {
      await setOrderStatus(order.id, status, note)
      notify(`${order.order_code} set to ${status.replace('_', ' ')}.`, 'success')
      setActive(null)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not update the order.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Orders"
        description="Confirm payments, release files, and close orders. Slot state follows the status change."
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {[{ value: 'all', label: 'All' }, ...statusOptions].map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => {
              const next = new URLSearchParams(searchParams)
              if (option.value === 'all') next.delete('status')
              else next.set('status', option.value)
              setSearchParams(next, { replace: true })
            }}
            className={
              'border px-2.5 py-1 text-xs transition-colors ' +
              (statusParam === option.value
                ? 'border-orange bg-orange/10 text-orange'
                : 'border-garage-700 text-garage-300 hover:border-garage-500')
            }
          >
            {option.label}
            <span className="ml-1.5 font-mono text-[10px] text-garage-500">{counts[option.value] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mb-3 flex items-center gap-2">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-garage-500" />
          <TextInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Code, buyer, phone, product"
            className="pl-8"
          />
        </div>
        <p className="text-xs text-garage-400">{filtered.length} shown</p>
      </div>

      {loading ? (
        <Spinner label="Loading orders" />
      ) : (
        <DataTable>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Product</Th>
              <Th>Buyer</Th>
              <Th>Total</Th>
              <Th>Status</Th>
              <Th>Window</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((order) => {
              const expired = order.status === 'pending' && new Date(order.expires_at).getTime() <= Date.now()
              return (
                <tr key={order.id} className="hover:bg-garage-900/60">
                  <Td>
                    <p className="font-mono text-[11px] text-offwhite">{order.order_code}</p>
                    <p className="text-[10px] text-garage-500">{relativeTime(order.created_at)}</p>
                  </Td>
                  <Td className="text-xs">
                    {order.product_name}
                    <span className="block font-mono text-[10px] text-garage-500">
                      {order.product_sku} ×{order.quantity}
                    </span>
                  </Td>
                  <Td className="text-xs">
                    {order.buyer_name}
                    <span className="block font-mono text-[10px] text-garage-500">{displayPhone(order.buyer_whatsapp)}</span>
                  </Td>
                  <Td className="whitespace-nowrap font-mono text-xs">{formatPrice(order.total_price)}</Td>
                  <Td>
                    <OrderStatusPill status={order.status} />
                    {order.payment_proof_path ? (
                      <span className="mt-1 block text-[10px] text-amber">receipt on file</span>
                    ) : null}
                  </Td>
                  <Td className="whitespace-nowrap text-[11px]">
                    {order.status === 'pending' ? (
                      <span className={expired ? 'text-signal-red' : 'text-amber'}>
                        {expired ? 'Expired' : countdown(order.expires_at)}
                      </span>
                    ) : order.delivered_at ? (
                      <span className="text-signal-green">{formatDateTime(order.delivered_at)}</span>
                    ) : (
                      <span className="text-garage-500">—</span>
                    )}
                  </Td>
                  <Td>
                    <Button variant="secondary" size="sm" onClick={() => void openDetail(order)}>
                      Open
                    </Button>
                  </Td>
                </tr>
              )
            })}
            {filtered.length === 0 ? (
              <tr>
                <Td className="text-center text-garage-400">No orders match this filter.</Td>
              </tr>
            ) : null}
          </tbody>
        </DataTable>
      )}

      {active ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 px-4 py-8">
          <div className="w-full max-w-2xl border border-garage-600 bg-garage-900">
            <div className="flex items-center justify-between border-b border-garage-700 px-4 py-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-garage-500">Order</p>
                <h2 className="font-display text-xl">{active.order_code}</h2>
              </div>
              <button type="button" onClick={() => setActive(null)} className="text-garage-400 hover:text-offwhite" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-4 p-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="border border-garage-800 p-3">
                  <p className="label-eyebrow">Product</p>
                  <p className="mt-0.5 text-sm text-offwhite">{active.product_name}</p>
                  <p className="font-mono text-[10px] text-garage-500">
                    {active.product_sku} × {active.quantity}
                  </p>
                </div>
                <div className="border border-garage-800 p-3">
                  <p className="label-eyebrow">Total</p>
                  <p className="mt-0.5 font-display text-xl text-amber">{formatPrice(active.total_price)}</p>
                </div>
                <div className="border border-garage-800 p-3">
                  <p className="label-eyebrow">Buyer</p>
                  <p className="mt-0.5 text-sm text-offwhite">{active.buyer_name}</p>
                  <a
                    href={`https://wa.me/${active.buyer_whatsapp}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-mono text-[10px] text-amber hover:text-orange"
                  >
                    {displayPhone(active.buyer_whatsapp)}
                  </a>
                </div>
                <div className="border border-garage-800 p-3">
                  <p className="label-eyebrow">Routing</p>
                  <p className="mt-0.5 text-sm text-offwhite">{active.route_target === 'admin' ? 'Admin' : 'Owner'}</p>
                  <p className="text-[10px] text-garage-500">
                    {active.assigned_admin_id ? 'Assigned to a staff member' : 'Unassigned'}
                  </p>
                </div>
              </div>

              {active.buyer_note ? (
                <div className="border border-garage-800 p-3">
                  <p className="label-eyebrow">Buyer note</p>
                  <p className="mt-1 text-sm leading-relaxed text-garage-200">{active.buyer_note}</p>
                </div>
              ) : null}

              <div className="border border-garage-800 p-3">
                <p className="label-eyebrow">Payment</p>
                {active.payment_proof_path ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    {proofLoading ? (
                      <span className="text-xs text-garage-400">Opening receipt…</span>
                    ) : proofUrl ? (
                      <a
                        href={proofUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 text-xs text-amber hover:text-orange"
                      >
                        <ExternalLink className="size-3.5" /> Open receipt
                      </a>
                    ) : (
                      <span className="text-xs text-signal-red">{proofError ?? 'Receipt unavailable'}</span>
                    )}
                    <span className="text-[10px] text-garage-500">
                      Submitted {formatDateTime(active.payment_submitted_at)}
                    </span>
                    {active.payment_reference ? (
                      <span className="font-mono text-[10px] text-garage-400">Ref: {active.payment_reference}</span>
                    ) : null}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-garage-400">No receipt uploaded.</p>
                )}
              </div>

              <div>
                <label htmlFor="admin-note" className="text-xs font-medium uppercase tracking-[0.12em] text-garage-200">
                  Admin note
                </label>
                <TextArea
                  id="admin-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="mt-1.5 min-h-20"
                  placeholder="Delivery details, reason for rejection, or anything the next admin needs."
                />
              </div>

              <div className="flex flex-wrap gap-2 border-t border-garage-700 pt-3">
                {selectableTransitions[active.status].map((status) => (
                  <Button
                    key={status}
                    size="sm"
                    variant={status === 'cancelled' || status === 'expired' ? 'danger' : status === 'delivered' ? 'primary' : 'secondary'}
                    loading={busyId === active.id}
                    icon={status === 'paid' || status === 'delivered' ? <Check className="size-3.5" /> : <Clock className="size-3.5" />}
                    onClick={() => void updateStatus(active, status)}
                  >
                    {statusOptions.find((option) => option.value === status)?.label}
                  </Button>
                ))}
                {selectableTransitions[active.status].length === 0 ? (
                  <p className="text-xs text-garage-400">This order is closed. Status cannot change.</p>
                ) : null}
                {profile?.role === 'owner' && active.status !== 'delivered' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Download className="size-3.5" />}
                    onClick={() => void updateStatus(active, 'expired')}
                  >
                    Mark expired
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Select
          value={statusParam}
          onChange={(event) => {
            const next = new URLSearchParams(searchParams)
            if (event.target.value === 'all') next.delete('status')
            else next.set('status', event.target.value)
            setSearchParams(next, { replace: true })
          }}
          className="w-auto"
          aria-label="Filter orders by status"
        >
          <option value="all">All statuses</option>
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <p className="text-xs text-garage-500">Signed receipt links expire after ten minutes.</p>
      </div>
    </>
  )
}
