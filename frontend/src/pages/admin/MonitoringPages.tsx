import { useEffect, useState } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import {
  GitCompareArrows, FileImage, Users, Search, Filter, ChevronDown,
  Calendar, MapPin, User, CheckCircle2, XCircle, AlertCircle, Sparkles, Clock, ShieldCheck,
} from 'lucide-react'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Pagination } from '../../components/ui/Pagination'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { api } from '../../services/api'
import type { ApiMatch } from '../family/MatchPages'

interface ApiFalseMatch {
  id: number
  match_id: number
  match_ref: string | null
  found_report_id: number
  candidate_id: number
  similarity_score: number
  verification_status: string
  rejection_reason: string | null
  image_quality: string | null
  created_at: string
}

interface Analytics {
  total_potential_matches: number
  approved_matches: number
  rejected_candidates: number
  pending_verification: number
  rejection_reason_distribution: Record<string, number>
  image_quality_issues: Record<string, number>
  monthly_matching_trend: { month: string; matches: number }[]
  monthly_decision_trend: { month: string; approved: number; rejected: number }[]
  similarity_distribution: { range: string; count: number }[]
  performance_metrics: {
    labelled_decided: number
    true_positives: number
    false_positives: number
    true_negatives: number
    false_negatives: number
    precision: number | null
    recall: number | null
    f1_score: number | null
    false_acceptance_rate: number | null
    false_rejection_rate: number | null
  } | null
  ground_truth_labelled: number
}

const COLORS = ['#2563eb', '#0f172a', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#65a30d', '#db2777']
const PAGE_SIZE = 5

interface ApiPerson {
  id: number
  person_id: string
  full_name: string
  age: number
  gender: string
  last_seen_location: string
  missing_date: string
  status: string
  created_at: string
}

interface ApiAdminReport {
  id: number
  report_id: string
  found_location: string
  found_date: string
  status: string
  created_at: string
}

export function MissingPersonManagementPage() {
  const [rows, setRows] = useState<ApiPerson[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Found' | 'Closed'>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    api.get<ApiPerson[]>('/admin/missing-persons')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const filtered = rows.filter((p) => {
    const matchesQuery = [p.full_name, p.person_id, p.last_seen_location].join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter
    return matchesQuery && matchesStatus
  })
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const getAvatarColors = (name: string) => {
    const colors = [
      { bg: 'bg-violet-100', text: 'text-violet-700' },
      { bg: 'bg-rose-100', text: 'text-rose-700' },
      { bg: 'bg-amber-100', text: 'text-amber-700' },
      { bg: 'bg-cyan-100', text: 'text-cyan-700' },
      { bg: 'bg-emerald-100', text: 'text-emerald-700' },
      { bg: 'bg-blue-100', text: 'text-blue-700' },
    ]
    const index = name.charCodeAt(0) % colors.length
    return colors[index]
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const active = rows.filter((p) => p.status === 'Active').length
  const found = rows.filter((p) => p.status === 'Found').length
  const closed = rows.filter((p) => p.status === 'Closed').length

  const statCards = [
    { label: 'Total Registrations', value: loading ? '—' : rows.length, icon: Users, chip: 'bg-blue-50 text-blue-600', gradient: 'from-blue-500 to-blue-600' },
    { label: 'Active Cases', value: loading ? '—' : active, icon: AlertCircle, chip: 'bg-amber-50 text-amber-600', gradient: 'from-amber-500 to-amber-600' },
    { label: 'Found', value: loading ? '—' : found, icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600', gradient: 'from-emerald-500 to-emerald-600' },
    { label: 'Closed', value: loading ? '—' : closed, icon: XCircle, chip: 'bg-slate-50 text-slate-600', gradient: 'from-slate-500 to-slate-600' },
  ]

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'Active', label: 'Active' },
    { value: 'Found', label: 'Found' },
    { value: 'Closed', label: 'Closed' },
  ]

  const columns: Column<ApiPerson>[] = [
    { key: 'person_id', header: 'ID', render: (r) => (
      <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">{r.person_id}</span>
    ) },
    { key: 'full_name', header: 'Name', render: (r) => {
      const colors = getAvatarColors(r.full_name)
      return (
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-xl ${colors.bg} ${colors.text} flex items-center justify-center font-semibold text-sm shrink-0 shadow-sm`}>
            {getInitials(r.full_name)}
          </div>
          <div>
            <p className="text-sm font-semibold text-navy">{r.full_name}</p>
            <p className="text-xs text-slate-500">{r.gender}</p>
          </div>
        </div>
      )
    }},
    { key: 'age', header: 'Age', render: (r) => (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
        <User size={14} className="shrink-0" /> {r.age} yrs
      </span>
    ) },
    { key: 'last_seen_location', header: 'Last Seen', render: (r) => (
      <div className="flex items-center gap-1.5 text-sm text-slate-600">
        <MapPin size={14} className="shrink-0 text-slate-400" /> {r.last_seen_location}
      </div>
    ) },
    { key: 'created_at', header: 'Registered', render: (r) => (
      <div className="flex items-center gap-1.5 text-sm text-slate-600">
        <Calendar size={14} className="shrink-0 text-slate-400" /> {r.created_at.slice(0, 10)}
      </div>
    ) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-8">
      {/* Gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-rose-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-violet-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <Sparkles size={11} /> Case Management
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">Missing Person Registrations</h2>
          <p className="text-slate-300 text-sm mt-2 max-w-2xl">Track and manage all missing person cases registered in the system.</p>
        </div>
      </div>

      {/* Stats cards */}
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
                </div>
                <span className={`p-2.5 rounded-xl bg-white/10 text-white transition-transform group-hover:scale-110 group-hover:rotate-3 duration-300`}>
                  <s.icon size={20} />
                </span>
              </div>
              <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${s.gradient} rounded-full transition-all duration-500`}
                  style={{ width: loading ? '0%' : `${Math.min((Number(s.value) / Math.max(rows.length, 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters and search */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 animate-fade-up" style={{ animationDelay: '200ms' }}>
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            {/* Status filter */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="appearance-none pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer hover:border-slate-300 transition-colors"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Search */}
            <div className="relative flex-1 min-w-[200px] lg:min-w-[300px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, ID, or location…"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Results count */}
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-navy">{filtered.length}</span> case{filtered.length !== 1 ? 's' : ''} found
          </div>
        </div>
      </div>

      {/* Data table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '250ms' }}>
        {loading ? (
          <div className="p-8 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-slate-100 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 rounded w-32 animate-pulse" />
                  <div className="h-3 bg-slate-50 rounded w-48 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <div className="inline-flex p-5 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100 text-slate-300 mb-5">
              <Users size={40} />
            </div>
            <p className="font-display font-semibold text-lg text-navy">No cases found</p>
            <p className="text-sm text-slate-500 mt-2">{query ? 'Try adjusting your search or filters.' : 'No missing person cases registered yet.'}</p>
          </div>
        ) : (
          <>
            <DataTable columns={columns} data={pageRows} />
            <Pagination page={page} totalPages={Math.ceil(filtered.length / PAGE_SIZE)} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  )
}

export function AdminFoundReportsPage() {
  const [rows, setRows] = useState<ApiAdminReport[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'Processing' | 'Verified' | 'Rejected' | 'No Match'>('all')

  useEffect(() => {
    api.get<ApiAdminReport[]>('/admin/found-reports')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const filtered = rows.filter((r) => {
    const matchesQuery = [r.report_id, r.found_location].join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter
    return matchesQuery && matchesStatus
  })

  const processing = rows.filter((r) => r.status === 'Processing').length
  const verified = rows.filter((r) => r.status === 'Verified').length
  const rejected = rows.filter((r) => r.status === 'Rejected').length

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'Processing', label: 'Processing' },
    { value: 'Verified', label: 'Verified' },
    { value: 'Rejected', label: 'Rejected' },
    { value: 'No Match', label: 'No Match' },
  ]

  const columns: Column<ApiAdminReport>[] = [
    { key: 'report_id', header: 'Report ID', render: (r) => (
      <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">{r.report_id}</span>
    ) },
    { key: 'found_location', header: 'Found Location', render: (r) => (
      <div className="flex items-center gap-1.5 text-sm text-slate-600">
        <MapPin size={14} className="shrink-0 text-slate-400" /> {r.found_location}
      </div>
    ) },
    { key: 'found_date', header: 'Found Date', render: (r) => (
      <div className="flex items-center gap-1.5 text-sm text-slate-600">
        <Calendar size={14} className="shrink-0 text-slate-400" /> {r.found_date}
      </div>
    ) },
    { key: 'created_at', header: 'Submitted', render: (r) => (
      <div className="flex items-center gap-1.5 text-sm text-slate-600">
        <Calendar size={14} className="shrink-0 text-slate-400" /> {r.created_at.slice(0, 10)}
      </div>
    ) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-6">
      {/* Compact header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-indigo-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <Sparkles size={11} /> Report Management
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">Found-Person Reports</h2>
          <p className="text-slate-300 text-sm mt-2 max-w-2xl">Review and manage all found-person reports submitted by volunteers.</p>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border border-blue-200 p-5 animate-fade-up">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-blue-500 text-white">
              <GitCompareArrows size={20} />
            </span>
            <div>
              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Total</p>
              <p className="font-display font-bold text-2xl text-blue-900">{loading ? '—' : rows.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200 p-5 animate-fade-up" style={{ animationDelay: '50ms' }}>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-amber-500 text-white">
              <Search size={20} />
            </span>
            <div>
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Processing</p>
              <p className="font-display font-bold text-2xl text-amber-900">{loading ? '—' : processing}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200 p-5 animate-fade-up" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-emerald-500 text-white">
              <CheckCircle2 size={20} />
            </span>
            <div>
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Verified</p>
              <p className="font-display font-bold text-2xl text-emerald-900">{loading ? '—' : verified}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-rose-50 to-red-50 rounded-2xl border border-rose-200 p-5 animate-fade-up" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-rose-500 text-white">
              <XCircle size={20} />
            </span>
            <div>
              <p className="text-xs font-semibold text-rose-700 uppercase tracking-wide">Rejected</p>
              <p className="font-display font-bold text-2xl text-rose-900">{loading ? '—' : rejected}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and search */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 animate-fade-up" style={{ animationDelay: '200ms' }}>
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            {/* Status filter */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="appearance-none pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer hover:border-slate-300 transition-colors"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Search */}
            <div className="relative flex-1 min-w-[200px] lg:min-w-[300px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by report ID or location…"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Results count */}
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-navy">{filtered.length}</span> report{filtered.length !== 1 ? 's' : ''} found
          </div>
        </div>
      </div>

      {/* Data table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '250ms' }}>
        {loading ? (
          <div className="p-8 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-slate-100 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 rounded w-32 animate-pulse" />
                  <div className="h-3 bg-slate-50 rounded w-48 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <div className="inline-flex p-5 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100 text-slate-300 mb-5">
              <GitCompareArrows size={40} />
            </div>
            <p className="font-display font-semibold text-lg text-navy">No reports found</p>
            <p className="text-sm text-slate-500 mt-2">{query ? 'Try adjusting your search or filters.' : 'No found-person reports submitted yet.'}</p>
          </div>
        ) : (
          <DataTable columns={columns} data={filtered} />
        )}
      </div>
    </div>
  )
}

export function AIMatchMonitoringPage() {
  const [rows, setRows] = useState<ApiMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'Potential Match' | 'Pending Verification' | 'Under Review' | 'Approved' | 'Rejected' | 'No Match'>('all')

  const load = () => {
    api.get<ApiMatch[]>('/matching/results')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const setLabel = async (m: ApiMatch, label: string) => {
    await api.post(`/false-matches/${m.id}/ground-truth`, { label: label || null })
    load()
  }

  const filtered = rows.filter((m) => {
    const matchesQuery = [m.match_id, m.missing_person_name ?? ''].join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter
    return matchesQuery && matchesStatus
  })

  const aboveThreshold = rows.filter((m) => m.similarity >= m.threshold).length
  const pending = rows.filter((m) => ['Pending Verification', 'Potential Match', 'Under Review'].includes(m.status)).length
  const qualityWarnings = rows.filter((m) => m.quality_warnings.length > 0).length
  const approved = rows.filter((m) => m.status === 'Approved').length

  const statCards = [
    { label: 'Total Matches', value: loading ? '—' : rows.length, icon: GitCompareArrows, chip: 'bg-blue-50 text-blue-600', gradient: 'from-blue-500 to-blue-600' },
    { label: 'Above Threshold', value: loading ? '—' : aboveThreshold, icon: Search, chip: 'bg-violet-50 text-violet-600', gradient: 'from-violet-500 to-purple-600' },
    { label: 'Pending Review', value: loading ? '—' : pending, icon: Clock, chip: 'bg-amber-50 text-amber-600', gradient: 'from-amber-500 to-amber-600' },
    { label: 'Approved', value: loading ? '—' : approved, icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600', gradient: 'from-emerald-500 to-emerald-600' },
  ]

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'Potential Match', label: 'Potential Match' },
    { value: 'Pending Verification', label: 'Pending Verification' },
    { value: 'Under Review', label: 'Under Review' },
    { value: 'Approved', label: 'Approved' },
    { value: 'Rejected', label: 'Rejected' },
    { value: 'No Match', label: 'No Match' },
  ]

  const getSimilarityColor = (similarity: number, threshold: number) => {
    const pct = similarity * 100
    if (pct >= 90) return 'text-emerald-600 bg-emerald-50'
    if (pct >= 75) return 'text-blue-600 bg-blue-50'
    if (pct >= threshold * 100) return 'text-amber-600 bg-amber-50'
    return 'text-slate-600 bg-slate-50'
  }

  const columns: Column<ApiMatch>[] = [
    { key: 'match_id', header: 'Match ID', render: (r) => (
      <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">{r.match_id}</span>
    ) },
    { key: 'missing_person_name', header: 'Candidate', render: (r) => (
      <div className="flex items-center gap-2">
        <User size={14} className="shrink-0 text-slate-400" />
        <span className="text-sm text-slate-700">{r.missing_person_name ?? '—'}</span>
      </div>
    ) },
    { key: 'report_ref', header: 'Report', render: (r) => (
      <span className="text-sm text-slate-600">{r.report_ref ?? `#${r.found_report_id}`}</span>
    ) },
    { key: 'similarity', header: 'Similarity', render: (r) => {
      const pct = (r.similarity * 100).toFixed(1)
      const colorClass = getSimilarityColor(r.similarity, r.threshold)
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${colorClass}`}>
          {pct}%
        </span>
      )
    }},
    { key: 'threshold', header: 'Threshold', render: (r) => (
      <span className="text-xs text-slate-500">{(r.threshold * 100).toFixed(0)}%</span>
    ) },
    { key: 'model_version', header: 'Model', render: (r) => (
      <span className="text-xs text-slate-500 font-mono">{r.model_version}</span>
    ) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'ground_truth', header: 'Ground Truth', render: (r) => (
        <select
          value={r.ground_truth ?? ''}
          onChange={(e) => setLabel(r, e.target.value)}
          className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
        >
          <option value="">—</option>
          <option value="genuine">Genuine</option>
          <option value="impostor">Impostor</option>
        </select>
      ),
    },
    { key: 'created_at', header: 'Date', render: (r) => (
      <div className="flex items-center gap-1.5 text-sm text-slate-600">
        <Calendar size={14} className="shrink-0 text-slate-400" /> {r.created_at.slice(0, 10)}
      </div>
    ) },
  ]

  return (
    <div className="space-y-8">
      {/* Gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-violet-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <Sparkles size={11} /> AI Matching
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">AI Match Monitoring</h2>
          <p className="text-slate-300 text-sm mt-2 max-w-2xl">Monitor AI-powered face matching results and ground truth labels for performance evaluation.</p>
        </div>
      </div>

      {/* Stats cards */}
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
                </div>
                <span className={`p-2.5 rounded-xl bg-white/10 text-white transition-transform group-hover:scale-110 group-hover:rotate-3 duration-300`}>
                  <s.icon size={20} />
                </span>
              </div>
              <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${s.gradient} rounded-full transition-all duration-500`}
                  style={{ width: loading ? '0%' : `${Math.min((Number(s.value) / Math.max(rows.length, 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quality warning banner */}
      {qualityWarnings > 0 && (
        <div className="flex items-start gap-3 bg-gradient-to-r from-rose-50 to-red-50 border border-rose-200 rounded-2xl p-4 text-sm text-rose-800 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <span className="p-1.5 rounded-lg bg-rose-100 text-rose-600 shrink-0 mt-0.5">
            <FileImage size={16} />
          </span>
          <p><strong>{qualityWarnings} match(es)</strong> have image quality warnings. Review before verification.</p>
        </div>
      )}

      {/* Filters and search */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 animate-fade-up" style={{ animationDelay: '250ms' }}>
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            {/* Status filter */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="appearance-none pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer hover:border-slate-300 transition-colors"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Search */}
            <div className="relative flex-1 min-w-[200px] lg:min-w-[300px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by match ID or candidate name…"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Results count */}
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-navy">{filtered.length}</span> match{filtered.length !== 1 ? 'es' : ''} found
          </div>
        </div>
      </div>

      {/* Data table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '300ms' }}>
        {loading ? (
          <div className="p-8 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-slate-100 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 rounded w-32 animate-pulse" />
                  <div className="h-3 bg-slate-50 rounded w-48 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <div className="inline-flex p-5 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100 text-slate-300 mb-5">
              <GitCompareArrows size={40} />
            </div>
            <p className="font-display font-semibold text-lg text-navy">No matches found</p>
            <p className="text-sm text-slate-500 mt-2">{query ? 'Try adjusting your search or filters.' : 'No AI matches generated yet.'}</p>
          </div>
        ) : (
          <DataTable columns={columns} data={filtered} />
        )}
      </div>
    </div>
  )
}

export function FalseMatchHistoryPage() {
  const [rows, setRows] = useState<ApiFalseMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  useEffect(() => {
    api.get<ApiFalseMatch[]>('/false-matches')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const filtered = rows.filter((r) =>
    [r.match_ref ?? '', r.rejection_reason ?? ''].join(' ').toLowerCase().includes(query.toLowerCase()),
  )

  const highSimilarity = rows.filter((r) => r.similarity_score >= 0.75).length
  const qualityIssues = rows.filter((r) => r.image_quality).length

  const statCards = [
    { label: 'Total Rejected', value: loading ? '—' : rows.length, icon: XCircle, chip: 'bg-rose-50 text-rose-600', gradient: 'from-rose-500 to-red-500' },
    { label: 'High Similarity', value: loading ? '—' : highSimilarity, icon: AlertCircle, chip: 'bg-amber-50 text-amber-600', gradient: 'from-amber-500 to-amber-600' },
    { label: 'Quality Issues', value: loading ? '—' : qualityIssues, icon: FileImage, chip: 'bg-purple-50 text-purple-600', gradient: 'from-purple-500 to-violet-600' },
  ]

  const getSimilarityColor = (score: number) => {
    const pct = score * 100
    if (pct >= 90) return 'text-rose-600 bg-rose-50'
    if (pct >= 75) return 'text-amber-600 bg-amber-50'
    if (pct >= 50) return 'text-blue-600 bg-blue-50'
    return 'text-slate-600 bg-slate-50'
  }

  const columns: Column<ApiFalseMatch>[] = [
    { key: 'match_ref', header: 'Match', render: (r) => (
      <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">{r.match_ref ?? `#${r.match_id}`}</span>
    ) },
    { key: 'found_report_id', header: 'Report', render: (r) => (
      <span className="text-sm text-slate-600">#{r.found_report_id}</span>
    ) },
    { key: 'candidate_id', header: 'Candidate', render: (r) => (
      <div className="flex items-center gap-2">
        <User size={14} className="shrink-0 text-slate-400" />
        <span className="text-sm text-slate-600">#{r.candidate_id}</span>
      </div>
    ) },
    { key: 'similarity_score', header: 'Similarity', render: (r) => {
      const pct = (r.similarity_score * 100).toFixed(1)
      const colorClass = getSimilarityColor(r.similarity_score)
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${colorClass}`}>
          {pct}%
        </span>
      )
    }},
    { key: 'rejection_reason', header: 'Reason', render: (r) => (
      <span className="text-sm text-slate-700">{r.rejection_reason ?? '—'}</span>
    ) },
    { key: 'image_quality', header: 'Quality Issues', render: (r) => {
        if (!r.image_quality) return <span className="text-xs text-slate-400">—</span>
        try {
          const issues = JSON.parse(r.image_quality) as string[]
          return (
            <div className="flex flex-wrap gap-1">
              {issues.slice(0, 2).map((issue, i) => (
                <span key={i} className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                  {issue}
                </span>
              ))}
              {issues.length > 2 && <span className="text-xs text-slate-400">+{issues.length - 2}</span>}
            </div>
          )
        } catch { return <span className="text-xs text-slate-400">—</span> }
      } },
    { key: 'created_at', header: 'Rejected', render: (r) => (
      <div className="flex items-center gap-1.5 text-sm text-slate-600">
        <Calendar size={14} className="shrink-0 text-slate-400" /> {r.created_at.slice(0, 10)}
      </div>
    ) },
  ]

  return (
    <div className="space-y-8">
      {/* Gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-rose-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-red-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-rose-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <Sparkles size={11} /> Quality Control
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">False Match History</h2>
          <p className="text-slate-300 text-sm mt-2 max-w-2xl">Family-rejected candidates — recorded as rejected candidates, not automatically classified as confirmed false positives.</p>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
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
                </div>
                <span className={`p-2.5 rounded-xl bg-white/10 text-white transition-transform group-hover:scale-110 group-hover:rotate-3 duration-300`}>
                  <s.icon size={20} />
                </span>
              </div>
              <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${s.gradient} rounded-full transition-all duration-500`}
                  style={{ width: loading ? '0%' : `${Math.min((Number(s.value) / Math.max(rows.length, 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 animate-fade-up" style={{ animationDelay: '200ms' }}>
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px] lg:min-w-[300px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by match reference or rejection reason…"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Results count */}
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-navy">{filtered.length}</span> rejection{filtered.length !== 1 ? 's' : ''} found
          </div>
        </div>
      </div>

      {/* Data table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '250ms' }}>
        {loading ? (
          <div className="p-8 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-slate-100 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 rounded w-32 animate-pulse" />
                  <div className="h-3 bg-slate-50 rounded w-48 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <div className="inline-flex p-5 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100 text-slate-300 mb-5">
              <XCircle size={40} />
            </div>
            <p className="font-display font-semibold text-lg text-navy">No rejected matches</p>
            <p className="text-sm text-slate-500 mt-2">{query ? 'Try adjusting your search.' : 'No matches have been rejected by families yet.'}</p>
          </div>
        ) : (
          <DataTable columns={columns} data={filtered} />
        )}
      </div>
    </div>
  )
}

export function FeedbackAnalysisPage() {
  const [a, setA] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<Analytics>('/false-matches/analytics')
      .then((r) => setA(r.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading || !a) return <LoadingSpinner />

  const reasonCounts = Object.entries(a.rejection_reason_distribution)
    .map(([name, value]) => ({ name, value }))
    .sort((x, y) => y.value - x.value)
  const qualityIssues = Object.entries(a.image_quality_issues)
    .map(([name, value]) => ({ name, value }))
    .sort((x, y) => y.value - x.value)
  const decisionTrend = a.monthly_decision_trend.length
    ? a.monthly_decision_trend
    : a.monthly_matching_trend.map((m) => ({ month: m.month, approved: 0, rejected: 0 }))
  const m = a.performance_metrics

  const statCards = [
    { label: 'Potential Matches', value: a.total_potential_matches, icon: GitCompareArrows, chip: 'bg-blue-50 text-blue-600', gradient: 'from-blue-500 to-blue-600' },
    { label: 'Approved', value: a.approved_matches, icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600', gradient: 'from-emerald-500 to-emerald-600' },
    { label: 'Rejected', value: a.rejected_candidates, icon: XCircle, chip: 'bg-rose-50 text-rose-600', gradient: 'from-rose-500 to-rose-600' },
    { label: 'Pending', value: a.pending_verification, icon: Clock, chip: 'bg-amber-50 text-amber-600', gradient: 'from-amber-500 to-amber-600' },
  ]

  return (
    <div className="space-y-8">
      {/* Gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-purple-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <Sparkles size={11} /> Analytics Dashboard
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">Feedback Analysis</h2>
          <p className="text-slate-300 text-sm mt-2 max-w-2xl">Analyze rejection reasons, image quality issues, and model performance metrics.</p>
        </div>
      </div>

      {/* Stats cards */}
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
                </div>
                <span className={`p-2.5 rounded-xl bg-white/10 text-white transition-transform group-hover:scale-110 group-hover:rotate-3 duration-300`}>
                  <s.icon size={20} />
                </span>
              </div>
              <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${s.gradient} rounded-full transition-all duration-500`}
                  style={{ width: `${Math.min((s.value / a.total_potential_matches) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-navy">Rejected Matches by Reason</h3>
              <p className="text-xs text-slate-400 mt-0.5">Most common rejection reasons</p>
            </div>
          </div>
          <div className="h-64">
            {reasonCounts.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reasonCounts} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={140} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    cursor={{ fill: 'rgba(220, 38, 38, 0.05)' }}
                  />
                  <Bar dataKey="value" fill="#dc2626" radius={[0, 4, 4, 0]} name="Rejections" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <XCircle size={28} className="mb-2 opacity-50" />
                <p className="text-sm">No rejection feedback yet.</p>
              </div>
            )}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '250ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-navy">Feedback Distribution</h3>
              <p className="text-xs text-slate-400 mt-0.5">Breakdown by rejection reason</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{reasonCounts.reduce((a, b) => a + b.value, 0)} total</span>
          </div>
          <div className="h-64">
            {reasonCounts.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={reasonCounts} dataKey="value" nameKey="name" outerRadius={80} paddingAngle={3}>
                    {reasonCounts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    formatter={(v, name) => [`${v ?? 0} rejection${v === 1 ? '' : 's'}`, String(name)]}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <GitCompareArrows size={28} className="mb-2 opacity-50" />
                <p className="text-sm">No feedback recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '300ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-navy">Monthly Matching Activity</h3>
              <p className="text-xs text-slate-400 mt-0.5">Matches generated over time</p>
            </div>
          </div>
          <div className="h-56">
            {a.monthly_matching_trend.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={a.monthly_matching_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    cursor={{ fill: 'rgba(37, 99, 235, 0.05)' }}
                  />
                  <Bar dataKey="matches" fill="#2563eb" radius={[4, 4, 0, 0]} name="Matches" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <Clock size={28} className="mb-2 opacity-50" />
                <p className="text-sm">No data yet.</p>
              </div>
            )}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '350ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-navy">Approval / Rejection Trends</h3>
              <p className="text-xs text-slate-400 mt-0.5">Monthly decision breakdown</p>
            </div>
          </div>
          <div className="h-56">
            {decisionTrend.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={decisionTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                  <Legend />
                  <Bar dataKey="approved" stackId="a" fill="#16a34a" name="Approved" />
                  <Bar dataKey="rejected" stackId="a" fill="#dc2626" name="Rejected" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <CheckCircle2 size={28} className="mb-2 opacity-50" />
                <p className="text-sm">No decision data yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts row 3 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-navy">Image Quality Issues</h3>
              <p className="text-xs text-slate-400 mt-0.5">Quality warning breakdown</p>
            </div>
          </div>
          <div className="h-48">
            {qualityIssues.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={qualityIssues} dataKey="value" nameKey="name" outerRadius={70} paddingAngle={3}>
                    {qualityIssues.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    formatter={(v, name) => [`${v ?? 0} issue${v === 1 ? '' : 's'}`, String(name)]}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <FileImage size={28} className="mb-2 opacity-50" />
                <p className="text-sm">No quality warnings recorded.</p>
              </div>
            )}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '450ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-navy">Model Performance</h3>
              <p className="text-xs text-slate-400 mt-0.5">Ground-truth label metrics</p>
            </div>
          </div>
          {m ? (
            <>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                {([
                  ['Precision', m.precision], ['Recall', m.recall], ['F1 Score', m.f1_score],
                  ['False Acceptance Rate', m.false_acceptance_rate], ['False Rejection Rate', m.false_rejection_rate],
                ] as [string, number | null][]).map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">{k}</span>
                    <span className="font-semibold text-navy">{v == null ? '—' : v.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Based on <span className="font-semibold text-navy">{m.labelled_decided}</span> admin-labelled, decided match(es) · <span className="font-semibold text-navy">{a.ground_truth_labelled}</span> labelled total.
                Family decisions alone are not treated as ground truth.
              </p>
            </>
          ) : (
            <div className="mt-4 p-6 bg-slate-50 rounded-xl border border-slate-200 text-center">
              <ShieldCheck size={32} className="mx-auto mb-3 text-slate-400" />
              <p className="text-sm text-slate-600">
                No ground-truth labels yet. Admins can label matches as genuine/impostor to enable
                precision, recall, F1, FAR and FRR evaluation.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Similarity distribution */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '500ms' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display font-semibold text-navy">Similarity Score Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">Candidate similarity ranges</p>
          </div>
        </div>
        <div className="h-56">
          {a.similarity_distribution.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={a.similarity_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  cursor={{ fill: 'rgba(124, 58, 227, 0.05)' }}
                />
                <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Candidates" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <GitCompareArrows size={28} className="mb-2 opacity-50" />
              <p className="text-sm">No matches yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
