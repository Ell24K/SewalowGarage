import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Clock, Copy, MessageCircle, Package } from 'lucide-react'
import { supabase, toAppError } from '../lib/supabase'
import type { OrderStatus } from '../types/domain'
import { Section, Spinner, EmptyState } from '../components/ui/Layout'
import { OrderStatusPill } from '../components/ui/Pill'
import { AnchorButton, LinkButton } from '../components/ui/Button'
import { countdown, formatDateTime, formatPrice } from '../lib/format'
import { useResolvedSettings } from '../context/SiteContext'
import { useToast } from '../context/ToastContext'

interface OrderLookupRow {
  order_code: string
  product_name: string
  product_sku: string
  quantity: number
  total_price: number
  buyer_name: string
  status: OrderStatus
  has_proof: boolean
  route_target: 'owner' | 'admin' | null
  expires_at: string
  paid_at: string | null
  delivered_at: string | null
  created_at: string
}

export default function OrderPage() {
  const { code } = useParams<{ code: string }>()
  const settings = useResolvedSettings()
  const { notify } = useToast()
  const [order, setOrder] = useState<OrderLookupRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const loadOrder = async (orderCode: string) => {
    if (!supabase) throw toAppError('Supabase is not configured.')
    const { data, error: queryError } = await supabase.rpc('public_order_lookup', { p_order_code: orderCode })
    if (queryError) throw toAppError(queryError)
    const row = Array.isArray(data) ? (data[0] as OrderLookupRow | undefined) : undefined
    return row ?? null
  }

  useEffect(() => {
    let active = true
    if (!code) return
    setLoading(true)
    void (async () => {
      try {
        const row = await loadOrder(code)
        if (active) setOrder(row)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load that order.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [code])

  const targetName = order?.route_target === 'admin' ? settings.adminName : settings.ownerName
  const targetPhone = order?.route_target === 'admin' ? settings.adminWhatsapp : settings.ownerWhatsapp

  const waMessage = useMemo(() => {
    if (!order) return ''
    return [
      `Sewalow Garage — order ${order.order_code}`,
      `Product: ${order.product_name} (${order.product_sku})`,
      `Quantity: ${order.quantity}`,
      `Total: ${formatPrice(order.total_price)}`,
      `Buyer: ${order.buyer_name}`,
    ].join('\n')
  }, [order])

  const handleCopy = async () => {
    if (!order) return
    try {
      await navigator.clipboard.writeText(order.order_code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      notify('Could not copy. Select the code manually.', 'error')
    }
  }

  if (loading) {
    return (
      <Section>
        <Spinner label="Loading order" />
      </Section>
    )
  }

  if (error || !order) {
    return (
      <Section>
        <EmptyState
          icon={<Package className="size-8" strokeWidth={1.5} />}
          title="Order not found"
          description={error ?? 'Check the code in your WhatsApp message. Codes look like SG-260101-AB12C.'}
          action={<LinkButton to="/track">Track another order</LinkButton>}
        />
      </Section>
    )
  }

  const expiredByClock = order.status === 'pending' && new Date(order.expires_at).getTime() <= Date.now()

  return (
    <Section>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label-eyebrow mb-1">Order</p>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-3xl tracking-tight">{order.order_code}</h1>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 border border-garage-600 px-2 py-1 text-xs text-garage-300 hover:text-offwhite"
              >
                {copied ? <CheckCircle2 className="size-3.5 text-signal-green" /> : <Copy className="size-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-1 text-xs text-garage-500">Placed {formatDateTime(order.created_at)}</p>
          </div>
          <OrderStatusPill status={order.status} />
        </div>

        {order.status === 'pending' ? (
          <div className="mb-4 flex items-center gap-2 border border-amber/40 bg-amber/8 px-4 py-3 text-sm text-amber">
            <Clock className="size-4 shrink-0" />
            {expiredByClock ? 'The payment window closed. Slots were released.' : countdown(order.expires_at)}
          </div>
        ) : null}

        <div className="border border-garage-700 bg-garage-900">
          <div className="border-b border-garage-700 px-5 py-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-garage-500">{order.product_sku}</p>
                <p className="mt-0.5 font-display text-xl">{order.product_name}</p>
                <p className="mt-1 text-xs text-garage-400">
                  {order.quantity} × {formatPrice(order.total_price / order.quantity)}
                </p>
              </div>
              <p className="font-display text-2xl text-amber">{formatPrice(order.total_price)}</p>
            </div>
          </div>

          <dl className="divide-y divide-garage-800 px-5 text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-garage-400">Buyer</dt>
              <dd className="text-right text-garage-200">{order.buyer_name}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-garage-400">Routed to</dt>
              <dd className="text-right text-garage-200">{targetName}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-garage-400">Payment window</dt>
              <dd className="text-right text-garage-200">{formatDateTime(order.expires_at)}</dd>
            </div>
            {order.paid_at ? (
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-garage-400">Payment confirmed</dt>
                <dd className="text-right text-signal-green">{formatDateTime(order.paid_at)}</dd>
              </div>
            ) : null}
            {order.delivered_at ? (
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-garage-400">Delivered</dt>
                <dd className="text-right text-signal-green">{formatDateTime(order.delivered_at)}</dd>
              </div>
            ) : null}
          </dl>

          <div className="border-t border-garage-700 px-5 py-4">
            <p className="label-eyebrow mb-2">How to pay</p>
            <p className="text-sm leading-relaxed text-garage-300">
              {settings.paymentInstructions ||
                'Transfer the exact total, then confirm your order on WhatsApp. No receipt screenshot upload is required on this page.'}
            </p>
          </div>
        </div>

        {order.has_proof ? (
          <div className="mt-4 border border-garage-700 bg-garage-900 p-4">
            <p className="label-eyebrow mb-1">Receipt on file</p>
            <p className="text-xs leading-relaxed text-garage-400">
              Your receipt is stored privately and only the two admins can open it.
            </p>
          </div>
        ) : null}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <AnchorButton
            href={`https://wa.me/${targetPhone}?text=${encodeURIComponent(waMessage)}`}
            icon={<MessageCircle className="size-4" />}
          >
            Message {targetName}
          </AnchorButton>
          <LinkButton to="/track" variant="secondary">
            Track another order
          </LinkButton>
        </div>

        <p className="mt-6 text-xs leading-relaxed text-garage-500">
          Anyone with the order code can view its status, so keep the link private.
        </p>
      </div>
    </Section>
  )
}
