import clsx from 'clsx'
import type { SelectHTMLAttributes } from 'react'

const Select = ({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select
    className={clsx(
      'w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white focus:border-brand-400 focus:outline-none',
      className,
    )}
    {...props}
  >
    {children}
  </select>
)

export default Select
