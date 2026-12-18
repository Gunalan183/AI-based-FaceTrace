import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import {
  Users, UserCheck, FileImage, GitCompareArrows, Clock,
  CheckCircle2, XCircle, ArrowRight, Activity, Sparkles, Download,
} from 'lucide-react'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { api } from '../../services/api'
import type { ApiMatch } from '../family/MatchPages'

interface DashboardStats {
  total_families: number
  total_volunteers: number
  total_missing_persons: number
  total_found_reports: number
  potential_matches: number
  approved_matches: number
  rejected_matches: number
  pending_verification: number
}

interface Analytics {
  monthly_missing_persons: { month: string; count: number }[]
  monthly_found_reports: { month: string; count: number }[]
  monthly_matches: { month: string; count: number }[]
  monthly_decisions: { month: string; approved: number; rejected: number }[]
  match_status_distribution: Record<string, number>
  rejection_reason_distribution: Record<string, number>
  image_quality_issues: Record<string, number>
  similarity_distribution: { range: string; count: number }[]
}

interface ApiPerson {
  id: number; person_id: string; full_name: string; age: number
  last_seen_location: string; status: string; created_at: string
}
interface ApiReport {
  id: number; report_id: string; found_location: string; found_date: string
  status: string; created_at: string
}
interface ApiUser {
  id: number; name: string; email: string; role: string; status: string
}

const mergeMonthly = (...series: { month: string; count: number }[][]) => {
  const map = new Map<string, Record<string, number | string>>()
  series.forEach((s, i) => s.forEach((p) => {
    const row = map.get(p.month) ?? { month: p.month }
    row[`s${i}`] = p.count
    map.set(p.month, row)
  }))
  return [...map.values()].sort((a, b) => String(a.month).localeCompare(String(b.month)))
}

const statusColors: Record<string, string> = {
  Approved: '#10b981',
  'Pending Verification': '#f59e0b',
  'Potential Match': '#8b5cf6',
  'Under Review': '#0ea5e9',
  Rejected: '#f43f5e',
  'No Match': '#64748b',
}

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [persons, setPersons] = useState<ApiPerson[]>([])
  const [reports, setReports] = useState<ApiReport[]>([])
  const [matches, setMatches] = useState<ApiMatch[]>([])
  const [volunteers, setVolunteers] = useState<ApiUser[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get<DashboardStats>('/admin/dashboard'),
      api.get<Analytics>('/admin/analytics'),
      api.get<ApiPerson[]>('/admin/missing-persons?limit=4'),
      api.get<ApiReport[]>('/admin/found-reports?limit=4'),
      api.get<ApiMatch[]>('/admin/matches?limit=4'),
      api.get<ApiUser[]>('/admin/users?role=volunteer'),
    ])
      .then(([d, a, p, r, m, v]) => {
        setStats(d.data); setAnalytics(a.data)
        setPersons(p.data); setReports(r.data); setMatches(m.data); setVolunteers(v.data)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading || !stats || !analytics) return <LoadingSpinner />

  const monthlyData = mergeMonthly(
    analytics.monthly_missing_persons,
    analytics.monthly_found_reports,
    analytics.monthly_matches,
  )

  const statusData = [
    { name: 'Approved', value: stats.approved_matches, color: statusColors.Approved },
    { name: 'Pending', value: stats.potential_matches, color: statusColors['Potential Match'] },
    { name: 'Rejected', value: stats.rejected_matches, color: statusColors.Rejected },
    { name: 'No Match', value: (analytics.match_status_distribution['No Match'] ?? 0), color: statusColors['No Match'] },
  ].filter((d) => d.value > 0)

  const activeVolunteers = volunteers.filter((v) => v.status === 'Active').length
  const pendingVolunteers = volunteers.filter((v) => v.status === 'Pending').length

  const downloadCSV = (data: any[], filename: string) => {
    if (!data.length) return

    const headers = Object.keys(data[0])
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => {
        const value = row[header]
        const stringValue = value === null || value === undefined ? '' : String(value)
        // Escape quotes and wrap in quotes if contains comma
        return stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')
          ? `"${stringValue.replace(/"/g, '""')}"`
          : stringValue
      }).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `${filename}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const downloadStatsCSV = () => {
    const statsData = [
      { metric: 'Total Families', value: stats.total_families },
      { metric: 'Active Volunteers', value: activeVolunteers },
      { metric: 'Pending Volunteers', value: pendingVolunteers },
      { metric: 'Total Missing Persons', value: stats.total_missing_persons },
      { metric: 'Total Found Reports', value: stats.total_found_reports },
      { metric: 'Potential Matches', value: stats.potential_matches },
      { metric: 'Approved Matches', value: stats.approved_matches },
      { metric: 'Rejected Matches', value: stats.rejected_matches },
      { metric: 'Pending Verification', value: stats.pending_verification },
    ]
    downloadCSV(statsData, 'analytics-stats')
  }

  const downloadMonthlyCSV = () => {
    const monthlyData = analytics.monthly_missing_persons.map(m => ({
      month: m.month,
      missing_persons: m.count,
      found_reports: analytics.monthly_found_reports.find(r => r.month === m.month)?.count ?? 0,
      matches: analytics.monthly_matches.find(m2 => m2.month === m.month)?.count ?? 0,
    }))
    downloadCSV(monthlyData, 'monthly-activity')
  }


  const statCards = [
    { label: 'Families', value: stats.total_families, icon: Users, chip: 'bg-blue-50 text-blue-600', gradient: 'from-blue-500 to-blue-600' },
    { label: 'Volunteers', value: activeVolunteers, icon: UserCheck, chip: 'bg-emerald-50 text-emerald-600', gradient: 'from-emerald-500 to-emerald-600', hint: `${pendingVolunteers} pending` },
    { label: 'Missing Persons', value: stats.total_missing_persons, icon: FileImage, chip: 'bg-violet-50 text-violet-600', gradient: 'from-violet-500 to-purple-600' },
    { label: 'Found Reports', value: stats.total_found_reports, icon: GitCompareArrows, chip: 'bg-amber-50 text-amber-600', gradient: 'from-amber-500 to-amber-600' },
    { label: 'Potential Matches', value: stats.potential_matches, icon: Clock, chip: 'bg-amber-50 text-amber-600', gradient: 'from-amber-500 to-amber-600' },
    { label: 'Approved', value: stats.approved_matches, icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600', gradient: 'from-emerald-500 to-emerald-600' },
    { label: 'Rejected', value: stats.rejected_matches, icon: XCircle, chip: 'bg-rose-50 text-rose-600', gradient: 'from-rose-500 to-rose-600' },
    { label: 'Pending Verification', value: stats.pending_verification, icon: Activity, chip: 'bg-blue-50 text-blue-600', gradient: 'from-blue-500 to-blue-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Hero strip */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-24 -right-16 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 w-52 h-52 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-indigo-200 text-[11px] font-semibold px-2.5 py-1 rounded-full mb-3">
              <Sparkles size={11} /> Analytics Dashboard
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl">System Overview</h2>
            <p className="text-slate-300 text-sm mt-1.5 max-w-2xl">
              {stats.total_missing_persons} missing persons tracked · {stats.total_found_reports} found reports · {stats.approved_matches} matches confirmed
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={downloadStatsCSV}
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all hover:scale-105"
            >
              <Download size={16} /> Stats CSV
            </button>
            <button
              onClick={downloadMonthlyCSV}
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all hover:scale-105"
            >
              <Download size={16} /> Monthly CSV
            </button>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <div
            key={s.label}
            className="group relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white rounded-2xl border border-slate-700 shadow-lg p-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-fade-up"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-20 group-hover:opacity-30 transition-opacity duration-300`} />
            <div className="relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide">{s.label}</p>
                  <p className="font-display font-bold text-3xl text-white mt-2">{s.value}</p>
                  {s.hint && <p className="text-[11px] text-slate-400 mt-1">{s.hint}</p>}
                </div>
                <span className={`p-2.5 rounded-xl bg-white/10 text-white transition-transform group-hover:scale-110 group-hover:rotate-3 duration-300`}>
                  <s.icon size={20} />
                </span>
              </div>
              <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${s.gradient} rounded-full transition-all duration-500`}
                  style={{ width: `${Math.min((s.value / Math.max(stats.total_missing_persons, 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Monthly activity bar chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up overflow-hidden" style={{ animationDelay: '350ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-navy">Monthly Activity</h3>
              <p className="text-xs text-slate-400 mt-0.5">Registrations, reports, and matches over time</p>
            </div>
          </div>
          <div className="h-64 mt-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  cursor={{ fill: 'rgba(37,99,235,0.05)' }}
                />
                <Bar dataKey="s0" fill="#2563eb" name="Registrations" radius={[4, 4, 0, 0]} />
                <Bar dataKey="s1" fill="#0f172a" name="Found Reports" radius={[4, 4, 0, 0]} />
                <Bar dataKey="s2" fill="#d97706" name="Matches" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Match outcomes donut */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up overflow-hidden" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-navy">Match Outcomes</h3>
              <p className="text-xs text-slate-400 mt-0.5">Decision breakdown</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{statusData.reduce((a, b) => a + b.value, 0)} total</span>
          </div>
          <div className="mt-5 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
            <div className="h-40 w-40 sm:h-48 sm:w-48 shrink-0">
              {statusData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3} strokeWidth={0}>
                      {statusData.map((d) => <Cell key={d.name} fill={d.color} />)}
                    </Pie>
                    <Tooltip
                      formatter={(v, name) => [`${v ?? 0} match${v === 1 ? '' : 's'}`, String(name)]}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <GitCompareArrows size={28} className="mb-2 opacity-50" />
                  <p className="text-sm">No data</p>
                </div>
              )}
            </div>
            <div className="flex-1 w-full flex flex-wrap content-start gap-x-3 gap-y-1.5">
              {statusData.map((d) => (
                <div key={d.name} className="flex items-center gap-2 min-w-[100px]">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                  <span className="text-sm text-slate-600 flex-1 truncate">{d.name}</span>
                  <span className="text-sm font-semibold text-navy">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent missing persons */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up min-w-0" style={{ animationDelay: '450ms' }}>
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-display font-semibold text-navy text-sm">Recent Missing Persons</h3>
            <Link to="/admin/missing-persons" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">All <ArrowRight size={12} /></Link>
          </div>
          <div className="divide-y divide-slate-100">
            {persons.slice(0, 4).map((p) => (
              <Link key={p.id} to="/admin/missing-persons" className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                <span className="h-9 w-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                  <FileImage size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-navy truncate">{p.full_name}</p>
                  <p className="text-xs text-slate-500">{p.person_id} · age {p.age}</p>
                </div>
                <StatusBadge status={p.status} />
              </Link>
            ))}
            {!persons.length && <p className="px-5 py-8 text-sm text-slate-400 text-center">No records yet</p>}
          </div>
        </div>

        {/* Recent found reports */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up min-w-0" style={{ animationDelay: '500ms' }}>
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-display font-semibold text-navy text-sm">Recent Found Reports</h3>
            <Link to="/admin/found-reports" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">All <ArrowRight size={12} /></Link>
          </div>
          <div className="divide-y divide-slate-100">
            {reports.slice(0, 4).map((r) => (
              <Link key={r.id} to="/admin/found-reports" className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                <span className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <GitCompareArrows size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-navy truncate">{r.report_id}</p>
                  <p className="text-xs text-slate-500 truncate">{r.found_location}</p>
                </div>
                <StatusBadge status={r.status} />
              </Link>
            ))}
            {!reports.length && <p className="px-5 py-8 text-sm text-slate-400 text-center">No reports yet</p>}
          </div>
        </div>

        {/* Recent matches */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up min-w-0" style={{ animationDelay: '550ms' }}>
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-display font-semibold text-navy text-sm">Recent Matches</h3>
            <Link to="/admin/matches" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">All <ArrowRight size={12} /></Link>
          </div>
          <div className="divide-y divide-slate-100">
            {matches.slice(0, 4).map((m) => {
              const pct = Math.round(m.similarity * 100)
              return (
                <Link key={m.id} to="/admin/matches" className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                  <span className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Clock size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-navy truncate">{m.match_id}</p>
                    <p className="text-xs text-slate-500">{m.missing_person_name ?? '—'} · {pct}%</p>
                  </div>
                  <StatusBadge status={m.status} />
                </Link>
              )
            })}
            {!matches.length && <p className="px-5 py-8 text-sm text-slate-400 text-center">No matches yet</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
