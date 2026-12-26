import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/format'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'quiet'
type Size = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 font-medium tracking-wide transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap'

const variants: Record<Variant, string> = {
  primary: 'bg-orange text-garage-950 hover:bg-amber',
  secondary: 'bg-garage-800 text-offwhite border border-garage-600 hover:border-garage-500 hover:bg-garage-700',
  ghost: 'text-garage-200 hover:text-offwhite hover:bg-garage-800',
  danger: 'bg-signal-red/15 text-signal-red border border-signal-red/40 hover:bg-signal-red/25',
  quiet: 'text-garage-300 border border-transparent hover:text-orange',
}

const sizes: Record<Size, string> = {
  sm: 'text-xs px-3 h-8',
  md: 'text-sm px-4 h-10',
  lg: 'text-sm px-6 h-12',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : icon}
      {children}
    </button>
  )
}

interface LinkButtonProps {
  to: string
  variant?: Variant
  size?: Size
  icon?: ReactNode
  className?: string
  children: ReactNode
  external?: string
}

export function LinkButton({ to, variant = 'primary', size = 'md', icon, className, children }: LinkButtonProps) {
  return (
    <Link to={to} className={cn(base, variants[variant], sizes[size], className)}>
      {icon}
      {children}
    </Link>
  )
}

export function AnchorButton({
  href,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
}: {
  href: string
  variant?: Variant
  size?: Size
  icon?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={cn(base, variants[variant], sizes[size], className)}
    >
      {icon}
      {children}
    </a>
  )
}
