import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
} from 'recharts'
import {
  Users, GitCompareArrows, Clock, CheckCircle2, XCircle, Bell, ArrowRight,
  UserPlus, Sparkles, TrendingUp, Search,
} from 'lucide-react'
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

const stats = [
  { key: 'persons', title: 'Missing Persons', icon: Users, chip: 'bg-blue-50 text-blue-600', bar: 'from-blue-500 to-cyan-400' },
  { key: 'matches', title: 'Potential Matches', icon: GitCompareArrows, chip: 'bg-violet-50 text-violet-600', bar: 'from-violet-500 to-purple-400' },
  { key: 'pending', title: 'Pending Review', icon: Clock, chip: 'bg-amber-50 text-amber-600', bar: 'from-amber-500 to-orange-400' },
  { key: 'approved', title: 'Approved', icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600', bar: 'from-emerald-500 to-green-400' },
  { key: 'rejected', title: 'Rejected', icon: XCircle, chip: 'bg-rose-50 text-rose-600', bar: 'from-rose-500 to-red-400' },
] as const

function StatCard({ title, value, icon: Icon, chip, delay }: {
  title: string; value: number; icon: typeof Users; chip: string; delay: number
}) {
  return (
    <div
      className="group relative bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 animate-fade-up overflow-hidden"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`absolute top-0 left-0 h-1 w-full bg-gradient-to-r ${chip.split(' ')[0].replace('bg-', 'from-').replace('-50', '-500')} to-transparent opacity-0 group-hover:opacity-100 transition-opacity`} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[13px] font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-navy font-display tracking-tight">{value}</p>
        </div>
        <div className={`p-3 rounded-xl ${chip} transition-transform duration-300 group-hover:scale-110`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  )
}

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
  const unread = notifications.filter((n) => !n.read).length
  const values: Record<string, number> = { persons: persons.length, matches: matches.length, pending, approved, rejected }

  const outcomeStats = (() => {
    const approved = matches.filter((m) => m.status === 'Approved').length
    const rejected = matches.filter((m) => m.status === 'Rejected').length
    const pending = matches.filter((m) => PENDING.includes(m.status)).length
    const other = matches.length - approved - rejected - pending
    return [
      { name: 'Approved', value: approved, color: '#10b981' },
      { name: 'Pending Review', value: pending, color: '#f59e0b' },
      { name: 'Rejected', value: rejected, color: '#f43f5e' },
      { name: 'Other', value: other, color: '#94a3b8' },
    ].filter((d) => d.value > 0)
  })()

  const totalMatches = matches.length || 1

  return (
    <div className="space-y-6">
      {/* ============ Hero strip ============ */}
      <div className="relative overflow-hidden rounded-2xl bg-navy text-white px-6 py-5 sm:px-8 animate-fade-up">
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-14 w-56 h-56 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-blue-200 text-xs font-semibold px-3 py-1 rounded-full">
              <Sparkles size={12} /> Family Portal
            </span>
            <h2 className="mt-2 text-xl sm:text-2xl font-bold font-display leading-tight">
              Welcome back — every match brings them closer.
            </h2>
            <p className="mt-1.5 text-slate-300 text-sm leading-snug max-w-xl">
              {pending > 0
                ? `You have ${pending} potential match${pending > 1 ? 'es' : ''} waiting for your review.`
                : 'No matches waiting for review — we\'ll notify you when a volunteer submits a photo.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/family/register-person"
              className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-900/40 transition-all hover:-translate-y-0.5"
            >
              <UserPlus size={16} /> Register Person
            </Link>
            <Link
              to="/family/matches"
              className="inline-flex items-center gap-2 border border-white/25 hover:border-white/60 hover:bg-white/5 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
            >
              <Search size={16} /> Review Matches
            </Link>
          </div>
        </div>
      </div>

      {/* ============ Stats ============ */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {stats.map((s, i) => (
          <StatCard key={s.key} title={s.title} value={values[s.key]} icon={s.icon} chip={s.chip} delay={i * 60} />
        ))}
      </div>

      {/* ============ Chart + Notifications ============ */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-navy flex items-center gap-2">
                <TrendingUp size={17} className="text-blue-600" /> Match Outcomes
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Breakdown of all candidate matches</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">{matches.length} total</span>
          </div>
          <div className="h-64 mt-5">
            {outcomeStats.length ? (
              <div className="flex items-center gap-6 h-full">
                <div className="relative w-44 h-44 shrink-0 mx-auto">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={outcomeStats}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="68%"
                        outerRadius="92%"
                        paddingAngle={3}
                        cornerRadius={5}
                        strokeWidth={0}
                      >
                        {outcomeStats.map((d) => (
                          <Cell key={d.name} fill={d.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(15,23,42,0.08)', fontSize: '12px' }}
                        formatter={(v, name) => [`${v} matches`, name]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-3xl font-bold text-navy font-display">{matches.length}</span>
                    <span className="text-[11px] text-slate-400 font-medium">total matches</span>
                  </div>
                </div>
                <div className="flex-1 space-y-3 min-w-0">
                  {outcomeStats.map((d) => {
                    const pct = Math.round((d.value / matches.length) * 100)
                    return (
                      <div key={d.name} className="flex items-center gap-3">
                        <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-navy truncate">{d.name}</span>
                            <span className="text-slate-500 text-xs ml-2 shrink-0">{d.value} · {pct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: d.color }} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                  <GitCompareArrows size={22} className="text-slate-400" />
                </div>
                <p className="text-sm text-slate-400 max-w-xs">
                  No matching activity yet — matches appear here once volunteers submit found-person reports.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 animate-fade-up" style={{ animationDelay: '280ms' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-navy flex items-center gap-2">
              <Bell size={17} className="text-blue-600" /> Notifications
              {unread > 0 && (
                <span className="h-5 min-w-5 px-1 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">{unread}</span>
              )}
            </h3>
            <Link to="/family/notifications" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-0.5">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {notifications.length === 0 && (
              <div className="py-8 text-center">
                <Bell size={22} className="mx-auto text-slate-300" />
                <p className="mt-2 text-sm text-slate-400">No notifications yet.</p>
              </div>
            )}
            {notifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className={`group p-3.5 rounded-xl border transition-all hover:shadow-sm ${
                  n.read ? 'bg-slate-50/60 border-transparent' : 'bg-blue-50/60 border-blue-100'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {!n.read && <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shrink-0" />}
                  <div className={n.read ? 'pl-4' : ''}>
                    <p className="text-sm font-medium text-navy">{n.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{n.created_at.slice(0, 10)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ============ Recent Matches ============ */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '360ms' }}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="font-semibold text-navy">Recent Matches</h3>
            <p className="text-xs text-slate-400 mt-0.5">Latest AI-suggested candidates awaiting your decision</p>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/family/register-person" className="hidden sm:inline-flex text-sm font-semibold text-blue-600 hover:text-blue-700 items-center gap-1">
              <UserPlus size={14} /> Register Person
            </Link>
            <Link
              to="/family/matches"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold bg-navy hover:bg-slate-800 text-white px-4 py-2 rounded-xl transition-colors"
            >
              View all matches <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {matches.length === 0 && (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-100 flex items-center justify-center">
                <Search size={24} className="text-slate-400" />
              </div>
              <p className="mt-3 text-sm font-medium text-navy">No matches yet</p>
              <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">
                Once volunteers upload found-person photos, AI candidates will appear here for your review.
              </p>
            </div>
          )}
          {matches.slice(0, 5).map((m) => {
            const pct = Math.round(m.similarity * 100)
            return (
              <Link
                key={m.id}
                to="/family/matches"
                className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50/70 transition-colors group"
              >
                {/* similarity ring/bar */}
                <div className="hidden sm:block w-16 shrink-0">
                  <div className="flex justify-between text-[10px] font-semibold text-slate-400 mb-1">
                    <span>SIM</span><span className="text-navy">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${pct >= 80 ? 'from-emerald-500 to-green-400' : pct >= 60 ? 'from-blue-500 to-cyan-400' : 'from-amber-500 to-orange-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy truncate">
                    {m.match_id} · {m.missing_person_name ?? 'Restricted'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {m.created_at.slice(0, 10)} · {pct}% similarity
                  </p>
                </div>
                <StatusBadge status={m.status} />
                <ArrowRight size={15} className="text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
              </Link>
            )
          })}
        </div>
        {matches.length > 0 && (
          <div className="px-6 py-3 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <span>Showing {Math.min(5, matches.length)} of {matches.length} matches</span>
            <span className="inline-flex items-center gap-1"><TrendingUp size={12} /> {approved} approved · {rejected} rejected · {totalMatches - approved - rejected} open</span>
          </div>
        )}
      </div>
    </div>
  )
}
