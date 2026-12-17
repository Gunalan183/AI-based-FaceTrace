import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import {
  Users, GitCompareArrows, Clock, CheckCircle2, XCircle, Bell, ArrowRight, UserPlus,
} from 'lucide-react'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { api } from '../../services/api'
import type { ApiMatch } from './MatchPages'

interface ApiPerson {
  id: number
  person_id: string
  full_name: string
  status: string
  created_at: string
}

interface ApiNotification {
  id: number
  title: string
  message: string
  read: boolean
  created_at: string
}

const PENDING = ['Pending Verification', 'Potential Match', 'Under Review']

export function FamilyDashboard() {
  const [persons, setPersons] = useState<ApiPerson[]>([])
  const [matches, setMatches] = useState<ApiMatch[]>([])
  const [notifications, setNotifications] = useState<ApiNotification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get<ApiPerson[]>('/family/missing-persons'),
      api.get<ApiMatch[]>('/matching/results'),
      api.get<ApiNotification[]>('/notifications'),
    ])
      .then(([p, m, n]) => { setPersons(p.data); setMatches(m.data); setNotifications(n.data) })
      .catch(() => undefined)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner />

  const pending = matches.filter((m) => PENDING.includes(m.status)).length
  const approved = matches.filter((m) => m.status === 'Approved').length
  const rejected = matches.filter((m) => m.status === 'Rejected').length

  const monthlyStats = (() => {
    const counts = new Map<string, number>()
    matches.forEach((m) => {
      const month = m.created_at.slice(0, 7)
      counts.set(month, (counts.get(month) ?? 0) + 1)
    })
    return [...counts.entries()].sort().slice(-6).map(([month, count]) => ({ month, matches: count }))
  })()

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <DashboardCard title="Missing Persons" value={persons.length} icon={Users} tone="primary" />
        <DashboardCard title="Potential Matches" value={matches.length} icon={GitCompareArrows} tone="purple" />
        <DashboardCard title="Pending Verification" value={pending} icon={Clock} tone="amber" />
        <DashboardCard title="Approved" value={approved} icon={CheckCircle2} tone="green" />
        <DashboardCard title="Rejected" value={rejected} icon={XCircle} tone="red" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Matching Activity</h3>
          <div className="h-64 mt-4">
            {monthlyStats.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyStats}>
                  <defs>
                    <linearGradient id="matchGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="matches" stroke="#2563eb" fill="url(#matchGrad)" name="Matches" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="h-full flex items-center justify-center text-sm text-slate-400">
                No matching activity yet — matches appear here once volunteers submit found-person reports.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-navy flex items-center gap-2"><Bell size={16} /> Recent Notifications</h3>
            <Link to="/family/notifications" className="text-xs text-blue-600 hover:underline">View all</Link>
          </div>
          <div className="mt-4 space-y-3">
            {notifications.length === 0 && (
              <p className="text-sm text-slate-400">No notifications yet.</p>
            )}
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className={`p-3 rounded-lg text-sm ${n.read ? 'bg-slate-50' : 'bg-blue-50'}`}>
                <p className="font-medium text-navy">{n.title}</p>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-navy">Recent Matches</h3>
          <div className="flex gap-3">
            <Link to="/family/missing-persons" className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1">
              <UserPlus size={14} /> Register Person
            </Link>
            <Link to="/family/matches" className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1">
              View matches <ArrowRight size={14} />
            </Link>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {matches.length === 0 && (
            <p className="px-5 py-6 text-sm text-slate-400 text-center">No matches yet.</p>
          )}
          {matches.slice(0, 5).map((m) => (
            <div key={m.id} className="px-5 py-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-navy">{m.match_id} · {m.missing_person_name ?? 'Restricted'}</p>
                <p className="text-xs text-slate-500">Similarity {(m.similarity * 100).toFixed(0)}% · {m.created_at.slice(0, 10)}</p>
              </div>
              <StatusBadge status={m.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
