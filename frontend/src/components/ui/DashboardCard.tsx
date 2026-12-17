import { cn } from '../../utils/cn'
import type { LucideIcon } from 'lucide-react'

export function DashboardCard({
  title,
  value,
  icon: Icon,
  hint,
  tone = 'primary',
}: {
  title: string
  value: string | number
  icon: LucideIcon
  hint?: string
  tone?: 'primary' | 'green' | 'amber' | 'red' | 'purple'
}) {
  const tones = {
    primary: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
  }
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <p className="mt-1 text-2xl font-bold text-navy">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        </div>
        <div className={cn('p-3 rounded-lg', tones[tone])}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  )
}
