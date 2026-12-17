import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'
import { EmptyState } from './EmptyState'
import { Inbox } from 'lucide-react'

export interface Column<T> {
  key: string
  header: string
  render?: (row: T) => ReactNode
  className?: string
}

export function DataTable<T extends { id: number | string }>({
  columns,
  data,
  emptyTitle = 'No records found',
  emptyDescription,
}: {
  columns: Column<T>[]
  data: T[]
  emptyTitle?: string
  emptyDescription?: string
}) {
  if (data.length === 0) {
    return <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500">
            {columns.map((c) => (
              <th key={c.key} className={cn('px-4 py-3 font-medium whitespace-nowrap', c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50">
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 text-slate-700 align-middle', c.className)}>
                  {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
