import clsx from 'clsx'
import type { ReactNode } from 'react'

type BadgeVariant = 'success' | 'warning' | 'neutral'

const variantClass: Record<BadgeVariant, string> = {
  success: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
  warning: 'bg-amber-500/20 text-amber-100 border-amber-500/40',
  neutral: 'bg-white/10 text-white/70 border-white/20',
}

const Badge = ({ variant = 'neutral', children }: { variant?: BadgeVariant; children: ReactNode }) => (
  <span className={clsx('rounded-full border px-3 py-1 text-xs uppercase tracking-widest', variantClass[variant])}>
    {children}
  </span>
)

export default Badge
