import type { ReactNode } from 'react'
import { cn } from '../../lib/format'

export function Section({
  children,
  className,
  id,
  bleed = false,
}: {
  children: ReactNode
  className?: string
  id?: string
  bleed?: boolean
}) {
  return (
    <section id={id} className={cn('px-5 sm:px-8 lg:px-12', bleed ? '' : 'py-14 sm:py-20', className)}>
      <div className="mx-auto w-full max-w-[1180px]">{children}</div>
    </section>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-garage-700 pb-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="label-eyebrow mb-2">{eyebrow}</p> : null}
        <h2 className="text-3xl sm:text-4xl">{title}</h2>
        {description ? <p className="mt-2 text-sm leading-relaxed text-garage-300">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

export function Panel({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'aside' | 'article' | 'section'
}) {
  return (
    <Tag className={cn('border border-garage-700 bg-garage-900', className)}>{children}</Tag>
  )
}

export function StatBlock({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string
  value: ReactNode
  hint?: string
  tone?: 'default' | 'accent' | 'warning' | 'danger'
}) {
  const tones = {
    default: 'text-offwhite',
    accent: 'text-orange',
    warning: 'text-amber',
    danger: 'text-signal-red',
  }
  return (
    <div className="border border-garage-700 bg-garage-900 p-4">
      <p className="label-eyebrow">{label}</p>
      <p className={cn('mt-1.5 font-display text-2xl tracking-tight', tones[tone])}>{value}</p>
      {hint ? <p className="mt-1 text-[11px] leading-snug text-garage-500">{hint}</p> : null}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-garage-700 bg-garage-900/40 px-6 py-14 text-center">
      {icon ? <div className="mb-3 text-garage-500">{icon}</div> : null}
      <p className="font-display text-xl text-offwhite">{title}</p>
      {description ? <p className="mt-1.5 max-w-md text-sm leading-relaxed text-garage-300">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Alert({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success'
  title?: string
  children: ReactNode
}) {
  const tones = {
    info: 'border-garage-600 bg-garage-850 text-garage-200',
    warning: 'border-amber/40 bg-amber/8 text-amber',
    danger: 'border-signal-red/40 bg-signal-red/8 text-signal-red',
    success: 'border-signal-green/35 bg-signal-green/8 text-signal-green',
  }
  return (
    <div className={cn('border px-4 py-3 text-sm leading-relaxed', tones[tone])} role="status">
      {title ? <p className="mb-1 font-medium">{title}</p> : null}
      <div className={tone === 'info' ? 'text-garage-200' : ''}>{children}</div>
    </div>
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-garage-300">
      <span className="size-4 animate-spin rounded-full border-2 border-garage-600 border-t-orange" />
      {label ?? 'Loading'}
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="border border-garage-700 bg-garage-900">
      <div className="aspect-[4/3] animate-pulse bg-garage-800" />
      <div className="space-y-2 p-4">
        <div className="h-3 w-20 animate-pulse bg-garage-800" />
        <div className="h-4 w-3/4 animate-pulse bg-garage-800" />
        <div className="h-3 w-1/2 animate-pulse bg-garage-800" />
      </div>
    </div>
  )
}
