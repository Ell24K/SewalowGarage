import type { ReactNode } from 'react'
import { cn } from '../../lib/format'

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-garage-700 pb-4">
      <div>
        <h1 className="font-display text-2xl tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-garage-300">{description}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
    </div>
  )
}

export function DataTable({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto border border-garage-700', className)}>
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">{children}</table>
    </div>
  )
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'whitespace-nowrap border-b border-garage-700 bg-garage-900 px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-garage-400',
        className,
      )}
    >
      {children}
    </th>
  )
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn('border-b border-garage-800 px-3 py-2.5 align-top text-garage-200', className)}>{children}</td>
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  wide?: boolean
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 px-4 py-8">
      <div className={cn('w-full border border-garage-600 bg-garage-900', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="flex items-center justify-between border-b border-garage-700 px-4 py-3">
          <h2 className="font-display text-lg">{title}</h2>
          <button type="button" onClick={onClose} className="text-garage-400 hover:text-offwhite" aria-label="Close">
            ×
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmBar({
  message,
  onCancel,
  onConfirm,
  busy,
  confirmLabel = 'Confirm',
  tone = 'danger',
}: {
  message: string
  onCancel: () => void
  onConfirm: () => void
  busy?: boolean
  confirmLabel?: string
  tone?: 'danger' | 'primary'
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-amber/40 bg-amber/8 px-3 py-2">
      <p className="text-xs text-amber">{message}</p>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="px-2 py-1 text-xs text-garage-300 hover:text-offwhite">
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={cn(
            'px-3 py-1 text-xs disabled:opacity-50',
            tone === 'danger' ? 'bg-signal-red text-white' : 'bg-orange text-garage-950',
          )}
        >
          {busy ? 'Working' : confirmLabel}
        </button>
      </div>
    </div>
  )
}
