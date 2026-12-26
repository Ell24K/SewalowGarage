import type { ReactNode } from 'react'
import type { ProductStatus, OrderStatus, RequestStatus, DutyStatus } from '../../types/domain'
import { cn } from '../../lib/format'

const productStyles: Record<ProductStatus, string> = {
  available: 'text-signal-green border-signal-green/35 bg-signal-green/10',
  low_stock: 'text-amber border-amber/40 bg-amber/10',
  sold_out: 'text-signal-red border-signal-red/40 bg-signal-red/10',
  hidden: 'text-garage-300 border-garage-600 bg-garage-800',
}

const productText: Record<ProductStatus, string> = {
  available: 'Available',
  low_stock: 'Low stock',
  sold_out: 'Sold out',
  hidden: 'Hidden',
}

export function StatusPill({ status }: { status: ProductStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]',
        productStyles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {productText[status]}
    </span>
  )
}

const orderStyles: Record<OrderStatus, string> = {
  pending: 'text-garage-200 border-garage-500 bg-garage-800',
  payment_review: 'text-amber border-amber/40 bg-amber/10',
  paid: 'text-signal-green border-signal-green/35 bg-signal-green/10',
  delivered: 'text-signal-green border-signal-green/35 bg-signal-green/5',
  cancelled: 'text-garage-300 border-garage-600 bg-garage-850',
  expired: 'text-signal-red border-signal-red/40 bg-signal-red/10',
}

const orderText: Record<OrderStatus, string> = {
  pending: 'Awaiting payment',
  payment_review: 'Payment review',
  paid: 'Paid',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  expired: 'Expired',
}

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]',
        orderStyles[status],
      )}
    >
      {orderText[status]}
    </span>
  )
}

const requestStyles: Record<RequestStatus, string> = {
  submitted: 'text-garage-200 border-garage-500 bg-garage-800',
  reviewing: 'text-amber border-amber/40 bg-amber/10',
  quoted: 'text-amber border-amber/40 bg-amber/5',
  accepted: 'text-signal-green border-signal-green/35 bg-signal-green/10',
  in_progress: 'text-orange border-orange/40 bg-orange/10',
  delivered: 'text-signal-green border-signal-green/35 bg-signal-green/5',
  declined: 'text-signal-red border-signal-red/40 bg-signal-red/10',
  cancelled: 'text-garage-300 border-garage-600 bg-garage-850',
}

const requestText: Record<RequestStatus, string> = {
  submitted: 'Submitted',
  reviewing: 'Reviewing',
  quoted: 'Quoted',
  accepted: 'Accepted',
  in_progress: 'In progress',
  delivered: 'Delivered',
  declined: 'Declined',
  cancelled: 'Cancelled',
}

export function RequestStatusPill({ status }: { status: RequestStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]',
        requestStyles[status],
      )}
    >
      {requestText[status]}
    </span>
  )
}

export function DutyPill({ status }: { status: DutyStatus }) {
  const map: Record<DutyStatus, { text: string; cls: string }> = {
    online: { text: 'On duty', cls: 'text-signal-green border-signal-green/35 bg-signal-green/10' },
    busy: { text: 'Busy', cls: 'text-amber border-amber/40 bg-amber/10' },
    offline: { text: 'Off duty', cls: 'text-garage-300 border-garage-600 bg-garage-850' },
  }
  const entry = map[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]',
        entry.cls,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {entry.text}
    </span>
  )
}

export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'orange' | 'amber' }) {
  const tones = {
    neutral: 'border-garage-600 text-garage-200',
    orange: 'border-orange/45 text-orange',
    amber: 'border-amber/45 text-amber',
  }
  return (
    <span className={cn('inline-flex items-center border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]', tones[tone])}>
      {children}
    </span>
  )
}
