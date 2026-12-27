import type { ReactNode } from 'react'
import type { ProductStatus, OrderStatus, RequestStatus, DutyStatus } from '../../types/domain'
import { cn } from '../../lib/format'

const productStyles: Record<ProductStatus, string> = {
  available: 'text-signal-green',
  low_stock: 'text-amber',
  sold_out: 'text-signal-red',
  hidden: 'text-garage-400',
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
        'inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em]',
        productStyles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {productText[status]}
    </span>
  )
}

const orderStyles: Record<OrderStatus, string> = {
  pending: 'text-garage-200',
  payment_review: 'text-amber',
  paid: 'text-signal-green',
  delivered: 'text-signal-green',
  cancelled: 'text-garage-400',
  expired: 'text-signal-red',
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
        'inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em]',
        orderStyles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {orderText[status]}
    </span>
  )
}

const requestStyles: Record<RequestStatus, string> = {
  submitted: 'text-garage-200',
  reviewing: 'text-amber',
  quoted: 'text-amber',
  accepted: 'text-signal-green',
  in_progress: 'text-orange',
  delivered: 'text-signal-green',
  declined: 'text-signal-red',
  cancelled: 'text-garage-400',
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
        'inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em]',
        requestStyles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {requestText[status]}
    </span>
  )
}

export function DutyPill({ status }: { status: DutyStatus }) {
  const map: Record<DutyStatus, { text: string; cls: string }> = {
    online: { text: 'On duty', cls: 'text-signal-green' },
    busy: { text: 'Busy', cls: 'text-amber' },
    offline: { text: 'Off duty', cls: 'text-garage-400' },
  }
  const entry = map[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em]',
        entry.cls,
      )}
    >
      <span className={cn('size-1.5 rounded-full bg-current', status === 'online' ? 'animate-pulse' : '')} />
      {entry.text}
    </span>
  )
}

export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'orange' | 'amber' }) {
  const tones = {
    neutral: 'text-garage-300',
    orange: 'text-orange',
    amber: 'text-amber',
  }
  return (
    <span className={cn('inline-flex items-center font-mono text-[11px] uppercase tracking-[0.16em]', tones[tone])}>
      {children}
    </span>
  )
}
