import { cn } from '../../utils/cn'
import type { MatchStatus } from '../../types'

const statusStyles: Record<string, string> = {
  Processing: 'bg-blue-50 text-blue-700 border-blue-200',
  'Potential Match': 'bg-amber-50 text-amber-700 border-amber-200',
  'Pending Verification': 'bg-purple-50 text-purple-700 border-purple-200',
  Approved: 'bg-green-50 text-green-700 border-green-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  'No Match': 'bg-slate-100 text-slate-600 border-slate-200',
  'Under Review': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  Active: 'bg-amber-50 text-amber-700 border-amber-200',
  Found: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-600 border-slate-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Suspended: 'bg-red-50 text-red-700 border-red-200',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

export function StatusBadge({ status, className }: { status: MatchStatus | string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
        statusStyles[status] ?? 'bg-slate-100 text-slate-600 border-slate-200',
        className,
      )}
    >
      {status}
    </span>
  )
}
