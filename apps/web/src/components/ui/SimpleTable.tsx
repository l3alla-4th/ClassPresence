import type { ReactNode } from 'react'
import clsx from 'clsx'

interface Column<T> {
  key: keyof T | string
  label: string
  render?: (row: T) => ReactNode
  className?: string
}

interface SimpleTableProps<T> {
  data: T[]
  columns: Column<T>[]
  emptyState?: ReactNode
}

const SimpleTable = <T,>({ data, columns, emptyState }: SimpleTableProps<T>) => (
  <div className="overflow-hidden rounded-3xl border border-white/10">
    <table className="w-full text-left text-sm text-white/80">
      <thead className="bg-white/5 text-xs uppercase tracking-widest text-white/60">
        <tr>
          {columns.map((col) => (
            <th key={String(col.key)} className={clsx('px-4 py-3', col.className)}>
              {col.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.length === 0 && (
          <tr>
            <td colSpan={columns.length} className="px-4 py-6 text-center text-white/40">
              {emptyState ?? 'Aucune donnée'}
            </td>
          </tr>
        )}
        {data.map((row, index) => (
          <tr key={index} className="border-t border-white/5">
            {columns.map((col) => (
              <td key={String(col.key)} className={clsx('px-4 py-3', col.className)}>
                {col.render ? col.render(row) : String(row[col.key as keyof T] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

export default SimpleTable
