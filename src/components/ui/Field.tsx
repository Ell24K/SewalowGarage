import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/format'

const control =
  'w-full bg-garage-950 border border-garage-600 text-offwhite placeholder:text-garage-500 px-3 text-sm transition-colors focus:border-orange focus-visible:outline-none disabled:opacity-50'

export function Field({
  label,
  hint,
  error,
  required,
  children,
  htmlFor,
}: {
  label: string
  hint?: string
  error?: string | null
  required?: boolean
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-garage-200">
          {label}
          {required ? <span className="text-orange"> *</span> : null}
        </span>
        {hint ? <span className="text-[11px] text-garage-500">{hint}</span> : null}
      </label>
      {children}
      {error ? <p className="text-xs text-signal-red">{error}</p> : null}
    </div>
  )
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, 'h-10', className)} {...rest} />
}

export function NumberInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="number" className={cn(control, 'h-10 font-mono', className)} {...rest} />
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, 'py-2 leading-relaxed min-h-24', className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(control, 'h-10 appearance-none pr-8', className)} {...rest}>
      {children}
    </select>
  )
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border border-garage-700 bg-garage-900 p-3 transition-colors hover:border-garage-600 has-[:checked]:border-orange/60">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-orange"
      />
      <span className="min-w-0">
        <span className="block text-sm text-offwhite">{label}</span>
        {description ? <span className="mt-0.5 block text-xs leading-relaxed text-garage-300">{description}</span> : null}
      </span>
    </label>
  )
}
