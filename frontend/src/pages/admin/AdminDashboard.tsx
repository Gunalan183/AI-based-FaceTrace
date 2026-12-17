import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import {
  Users, UserCheck, FileImage, GitCompareArrows, Clock,
  CheckCircle2, XCircle, ArrowRight, Activity,
} from 'lucide-react'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { DataTable, type Column } from '../../components/ui/DataTable'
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
    { name: 'Approved', value: stats.approved_matches, color: '#16a34a' },
    { name: 'Pending', value: stats.pending_verification + stats.potential_matches - stats.pending_verification, color: '#d97706' },
    { name: 'Rejected', value: stats.rejected_matches, color: '#dc2626' },
    { name: 'No Match', value: (analytics.match_status_distribution['No Match'] ?? 0), color: '#64748b' },
  ].filter((d) => d.value > 0)

  const activeVolunteers = volunteers.filter((v) => v.status === 'Active').length
  const pendingVolunteers = volunteers.filter((v) => v.status === 'Pending').length

  const personColumns: Column<ApiPerson>[] = [
    { key: 'person_id', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'age', header: 'Age' },
    { key: 'last_seen_location', header: 'Last Seen' },
    { key: 'created_at', header: 'Registered', render: (r) => r.created_at.slice(0, 10) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]
  const reportColumns: Column<ApiReport>[] = [
    { key: 'report_id', header: 'Report ID' },
    { key: 'found_location', header: 'Location' },
    { key: 'found_date', header: 'Date' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]
  const matchColumns: Column<ApiMatch>[] = [
    { key: 'match_id', header: 'Match ID' },
    { key: 'missing_person_name', header: 'Candidate', render: (r) => r.missing_person_name ?? '—' },
    { key: 'similarity', header: 'Similarity', render: (r) => `${(r.similarity * 100).toFixed(1)}%` },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'created_at', header: 'Date', render: (r) => r.created_at.slice(0, 10) },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Families" value={stats.total_families} icon={Users} tone="primary" />
        <DashboardCard title="Volunteers" value={activeVolunteers} icon={UserCheck} tone="green" hint={`${pendingVolunteers} pending`} />
        <DashboardCard title="Missing Persons" value={stats.total_missing_persons} icon={FileImage} tone="purple" />
        <DashboardCard title="Found Reports" value={stats.total_found_reports} icon={GitCompareArrows} tone="amber" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Potential Matches" value={stats.potential_matches} icon={Clock} tone="amber" />
        <DashboardCard title="Approved" value={stats.approved_matches} icon={CheckCircle2} tone="green" />
        <DashboardCard title="Rejected" value={stats.rejected_matches} icon={XCircle} tone="red" />
        <DashboardCard title="Pending Verification" value={stats.pending_verification} icon={Activity} tone="primary" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Monthly Activity</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="s0" fill="#2563eb" name="Registrations" radius={[4, 4, 0, 0]} />
                <Bar dataKey="s1" fill="#0f172a" name="Found Reports" radius={[4, 4, 0, 0]} />
                <Bar dataKey="s2" fill="#d97706" name="Matches" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Match Outcomes</h3>
          <div className="h-56 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {statusData.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-navy text-sm">Recent Missing Persons</h3>
            <Link to="/admin/missing-persons" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">All <ArrowRight size={12} /></Link>
          </div>
          <DataTable columns={personColumns} data={persons} />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-navy text-sm">Recent Found Reports</h3>
            <Link to="/admin/found-reports" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">All <ArrowRight size={12} /></Link>
          </div>
          <DataTable columns={reportColumns} data={reports} />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-navy text-sm">Recent Matches</h3>
            <Link to="/admin/matches" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">All <ArrowRight size={12} /></Link>
          </div>
          <DataTable columns={matchColumns} data={matches} />
        </div>
      </div>
    </div>
  )
}
