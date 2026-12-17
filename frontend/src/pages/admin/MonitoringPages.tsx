import { useEffect, useState } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { GitCompareArrows, FileImage, Users, Search } from 'lucide-react'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { SearchBar } from '../../components/ui/SearchBar'
import { Pagination } from '../../components/ui/Pagination'
import { DashboardCard } from '../../components/ui/DashboardCard'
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
  last_seen_location: string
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
  const [page, setPage] = useState(1)

  useEffect(() => {
    api.get<ApiPerson[]>('/admin/missing-persons')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const filtered = rows.filter((p) =>
    [p.full_name, p.person_id, p.last_seen_location].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const columns: Column<ApiPerson>[] = [
    { key: 'person_id', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'age', header: 'Age' },
    { key: 'last_seen_location', header: 'Last Seen' },
    { key: 'created_at', header: 'Registered', render: (r) => r.created_at.slice(0, 10) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between">
        <h3 className="font-semibold text-navy">Missing Person Registrations</h3>
        <div className="w-72"><SearchBar value={query} onChange={setQuery} placeholder="Search…" /></div>
      </div>
      {loading ? <LoadingSpinner /> : (
        <>
          <DataTable columns={columns} data={pageRows} />
          <Pagination page={page} totalPages={Math.ceil(filtered.length / PAGE_SIZE)} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}

export function AdminFoundReportsPage() {
  const [rows, setRows] = useState<ApiAdminReport[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  useEffect(() => {
    api.get<ApiAdminReport[]>('/admin/found-reports')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const filtered = rows.filter((r) =>
    [r.report_id, r.found_location].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  const columns: Column<ApiAdminReport>[] = [
    { key: 'report_id', header: 'Report ID' },
    { key: 'found_location', header: 'Location' },
    { key: 'found_date', header: 'Date' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'created_at', header: 'Submitted', render: (r) => r.created_at.slice(0, 10) },
  ]
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between">
        <h3 className="font-semibold text-navy">Found-Person Reports</h3>
        <div className="w-72"><SearchBar value={query} onChange={setQuery} placeholder="Search reports…" /></div>
      </div>
      {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={filtered} />}
    </div>
  )
}

export function AIMatchMonitoringPage() {
  const [rows, setRows] = useState<ApiMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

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

  const filtered = rows.filter((m) =>
    [m.match_id, m.missing_person_name ?? ''].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  const columns: Column<ApiMatch>[] = [
    { key: 'match_id', header: 'Match ID' },
    { key: 'missing_person_name', header: 'Candidate', render: (r) => r.missing_person_name ?? '—' },
    { key: 'report_ref', header: 'Report', render: (r) => r.report_ref ?? `#${r.found_report_id}` },
    { key: 'similarity', header: 'Similarity', render: (r) => `${(r.similarity * 100).toFixed(1)}%` },
    { key: 'threshold', header: 'Threshold', render: (r) => `${(r.threshold * 100).toFixed(0)}%` },
    { key: 'model_version', header: 'Model' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'ground_truth', header: 'Ground Truth', render: (r) => (
        <select
          value={r.ground_truth ?? ''}
          onChange={(e) => setLabel(r, e.target.value)}
          className="text-xs border border-slate-300 rounded px-1 py-0.5"
        >
          <option value="">—</option>
          <option value="genuine">Genuine</option>
          <option value="impostor">Impostor</option>
        </select>
      ),
    },
    { key: 'created_at', header: 'Date', render: (r) => r.created_at.slice(0, 10) },
  ]
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Total Matches" value={rows.length} icon={GitCompareArrows} tone="primary" />
        <DashboardCard title="Above Threshold" value={rows.filter((m) => m.similarity >= m.threshold).length} icon={Search} tone="purple" />
        <DashboardCard title="Pending" value={rows.filter((m) => ['Pending Verification', 'Potential Match', 'Under Review'].includes(m.status)).length} icon={GitCompareArrows} tone="amber" />
        <DashboardCard title="Quality Warnings" value={rows.filter((m) => m.quality_warnings.length > 0).length} icon={FileImage} tone="red" />
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-5 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between">
          <h3 className="font-semibold text-navy">AI Match Monitoring</h3>
          <div className="w-72"><SearchBar value={query} onChange={setQuery} placeholder="Search matches…" /></div>
        </div>
        {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={filtered} />}
      </div>
    </div>
  )
}

export function FalseMatchHistoryPage() {
  const [rows, setRows] = useState<ApiFalseMatch[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<ApiFalseMatch[]>('/false-matches')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const columns: Column<ApiFalseMatch>[] = [
    { key: 'match_ref', header: 'Match', render: (r) => r.match_ref ?? `#${r.match_id}` },
    { key: 'found_report_id', header: 'Report', render: (r) => `#${r.found_report_id}` },
    { key: 'candidate_id', header: 'Candidate', render: (r) => `#${r.candidate_id}` },
    { key: 'similarity_score', header: 'Similarity', render: (r) => `${(r.similarity_score * 100).toFixed(1)}%` },
    { key: 'rejection_reason', header: 'Reason', render: (r) => r.rejection_reason ?? '—' },
    { key: 'image_quality', header: 'Quality Issues', render: (r) => {
        if (!r.image_quality) return '—'
        try { return (JSON.parse(r.image_quality) as string[]).join(', ') || '—' } catch { return '—' }
      } },
    { key: 'created_at', header: 'Rejected', render: (r) => r.created_at.slice(0, 10) },
  ]
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-100">
        <h3 className="font-semibold text-navy">False Match History</h3>
        <p className="text-sm text-slate-500 mt-1">Family-rejected candidates — recorded as rejected candidates, not automatically classified as confirmed false positives.</p>
      </div>
      {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={rows} emptyTitle="No rejected matches" />}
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Potential Matches" value={a.total_potential_matches} icon={GitCompareArrows} tone="primary" />
        <DashboardCard title="Approved" value={a.approved_matches} icon={Users} tone="green" />
        <DashboardCard title="Rejected Candidates" value={a.rejected_candidates} icon={Users} tone="red" />
        <DashboardCard title="Pending" value={a.pending_verification} icon={Users} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Rejected Matches by Reason</h3>
          <div className="h-64 mt-4">
            {reasonCounts.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reasonCounts} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={140} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#dc2626" radius={[0, 4, 4, 0]} name="Rejections" />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-slate-400 mt-8 text-center">No rejection feedback yet.</p>}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Feedback Distribution</h3>
          <div className="h-64 mt-4">
            {reasonCounts.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={reasonCounts} dataKey="value" nameKey="name" outerRadius={80} paddingAngle={3}>
                    {reasonCounts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-slate-400 mt-8 text-center">No feedback recorded yet.</p>}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Monthly Matching Activity</h3>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={a.monthly_matching_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="matches" fill="#2563eb" radius={[4, 4, 0, 0]} name="Matches" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Approval / Rejection Trends</h3>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={decisionTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="approved" stackId="a" fill="#16a34a" name="Approved" />
                <Bar dataKey="rejected" stackId="a" fill="#dc2626" name="Rejected" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Image Quality Issues</h3>
          <div className="h-48 mt-4">
            {qualityIssues.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={qualityIssues} dataKey="value" nameKey="name" outerRadius={70} paddingAngle={3}>
                    {qualityIssues.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-slate-400 mt-8 text-center">No quality warnings recorded.</p>}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">Model Performance (ground-truth labels)</h3>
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
                Based on {m.labelled_decided} admin-labelled, decided match(es) · {a.ground_truth_labelled} labelled total.
                Family decisions alone are not treated as ground truth.
              </p>
            </>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              No ground-truth labels yet. Admins can label matches as genuine/impostor to enable
              precision, recall, F1, FAR and FRR evaluation.
            </p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="font-semibold text-navy">Similarity Score Distribution</h3>
        <div className="h-56 mt-4">
          {a.similarity_distribution.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={a.similarity_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Candidates" />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-slate-400 mt-8 text-center">No matches yet.</p>}
        </div>
      </div>
    </div>
  )
}
