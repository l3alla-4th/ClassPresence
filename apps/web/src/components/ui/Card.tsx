import type { ReactNode } from 'react'
import clsx from 'clsx'

interface CardProps {
  title?: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
}

const Card = ({ title, description, children, footer, className }: CardProps) => (
  <div className={clsx('rounded-3xl border border-white/10 bg-white/5 p-6 shadow-card', className)}>
    {(title || description) && (
      <header className="mb-4 space-y-1">
        {title && <h3 className="text-lg font-semibold text-white">{title}</h3>}
        {description && <p className="text-sm text-white/60">{description}</p>}
      </header>
    )}
    <div>{children}</div>
    {footer && <div className="mt-4 text-sm text-white/60">{footer}</div>}
  </div>
)

export default Card
