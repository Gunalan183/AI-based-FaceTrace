import { useEffect, useState } from 'react'
import { Bell, ScrollText, Settings, Save, Database, Mail } from 'lucide-react'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { SearchBar } from '../../components/ui/SearchBar'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { api } from '../../services/api'

const inputCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

interface AdminAnalytics {
  monthly_missing_persons: { month: string; count: number }[]
  monthly_found_reports: { month: string; count: number }[]
  monthly_matches: { month: string; count: number }[]
  monthly_decisions: { month: string; approved: number; rejected: number }[]
  match_status_distribution: Record<string, number>
  rejection_reason_distribution: Record<string, number>
  image_quality_issues: Record<string, number>
  similarity_distribution: { range: string; count: number }[]
}

interface AdminNotification {
  id: number
  title: string
  message: string
  type: string
  read: boolean
  created_at: string
}

interface AdminActivityLog {
  id: number
  user_id: number | null
  action: string
  entity: string
  entity_id: string | null
  created_at: string
}

const DATASETS = ['users', 'missing-persons', 'found-reports', 'matches', 'activity-logs']

function useAnalytics() {
  const [a, setA] = useState<AdminAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api.get<AdminAnalytics>('/admin/analytics')
      .then((r) => setA(r.data))
      .finally(() => setLoading(false))
  }, [])
  return { a, loading }
}

export function AnalyticsReportsPage() {
  const { a, loading } = useAnalytics()
  const [range, setRange] = useState('12m')
  const [exporting, setExporting] = useState<string | null>(null)

  const exportCsv = async (dataset: string) => {
    setExporting(dataset)
    try {
      const res = await api.get(`/admin/export/${dataset}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const link = document.createElement('a')
      link.href = url
      link.download = `facetrace-${dataset}.csv`
      link.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(null)
    }
  }

  // Merge monthly series into one table
  const months = new Map<string, { registrations: number; reports: number; matches: number; approved: number; rejected: number }>()
  a?.monthly_missing_persons.forEach((p) => { const r = months.get(p.month) ?? { registrations: 0, reports: 0, matches: 0, approved: 0, rejected: 0 }; r.registrations = p.count; months.set(p.month, r) })
  a?.monthly_found_reports.forEach((p) => { const r = months.get(p.month) ?? { registrations: 0, reports: 0, matches: 0, approved: 0, rejected: 0 }; r.reports = p.count; months.set(p.month, r) })
  a?.monthly_matches.forEach((p) => { const r = months.get(p.month) ?? { registrations: 0, reports: 0, matches: 0, approved: 0, rejected: 0 }; r.matches = p.count; months.set(p.month, r) })
  a?.monthly_decisions.forEach((p) => { const r = months.get(p.month) ?? { registrations: 0, reports: 0, matches: 0, approved: 0, rejected: 0 }; r.approved = p.approved; r.rejected = p.rejected; months.set(p.month, r) })
  const rangeMonths = range === '1m' ? 1 : range === '3m' ? 3 : range === '6m' ? 6 : 12
  const rows = [...months.entries()].sort().slice(-rangeMonths)

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-navy">Reports & Analytics</h3>
          <p className="text-sm text-slate-500">All figures are computed from database records.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <select value={range} onChange={(e) => setRange(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-sm">
            <option value="1m">Last month</option>
            <option value="3m">Last 3 months</option>
            <option value="6m">Last 6 months</option>
            <option value="12m">Last 12 months</option>
          </select>
          <select
            value=""
            onChange={(e) => e.target.value && exportCsv(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            disabled={exporting !== null}
          >
            <option value="">{exporting ? 'Exporting…' : 'Export dataset…'}</option>
            {DATASETS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="px-4 py-3 font-medium">Month</th>
              <th className="px-4 py-3 font-medium">Registrations</th>
              <th className="px-4 py-3 font-medium">Found Reports</th>
              <th className="px-4 py-3 font-medium">Matches</th>
              <th className="px-4 py-3 font-medium">Approved</th>
              <th className="px-4 py-3 font-medium">Rejected</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8"><LoadingSpinner /></td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No data in this range.</td></tr>
            ) : rows.map(([month, r]) => (
              <tr key={month} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-navy">{month}</td>
                <td className="px-4 py-3">{r.registrations}</td>
                <td className="px-4 py-3">{r.reports}</td>
                <td className="px-4 py-3">{r.matches}</td>
                <td className="px-4 py-3 text-green-700">{r.approved}</td>
                <td className="px-4 py-3 text-red-700">{r.rejected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {a && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Total Matches', String(a.monthly_matches.reduce((s, m) => s + m.count, 0))],
            ['Match Statuses', Object.keys(a.match_status_distribution).length.toString()],
            ['Feedback Reasons', Object.keys(a.rejection_reason_distribution).length.toString()],
            ['Similarity Buckets', String(a.similarity_distribution.reduce((s, b) => s + b.count, 0))],
          ].map(([k, v]) => (
            <div key={k} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <p className="text-sm text-slate-500">{k}</p>
              <p className="mt-1 text-2xl font-bold text-navy">{v}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function NotificationsManagementPage() {
  const [rows, setRows] = useState<AdminNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [form, setForm] = useState({ audience: 'all', title: '', message: '' })
  const [sending, setSending] = useState(false)
  const [sentMsg, setSentMsg] = useState<string | null>(null)

  const load = () => {
    api.get<AdminNotification[]>('/admin/notifications')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const filtered = rows.filter((n) =>
    [n.title, n.message].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  const columns: Column<AdminNotification>[] = [
    { key: 'title', header: 'Title' },
    { key: 'message', header: 'Message' },
    { key: 'type', header: 'Type' },
    { key: 'created_at', header: 'Sent', render: (r) => r.created_at.slice(0, 16).replace('T', ' ') },
    { key: 'read', header: 'Status', render: (r) => <StatusBadge status={r.read ? 'Approved' : 'Pending'} /> },
  ]

  const send = async () => {
    setSending(true); setSentMsg(null)
    try {
      const { data } = await api.post('/admin/notifications/broadcast', form)
      setSentMsg(`Sent to ${data.recipients} recipient(s)`)
      setForm({ ...form, title: '', message: '' })
      load()
    } catch {
      setSentMsg('Send failed')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="font-semibold text-navy mb-4 flex items-center gap-2"><Mail size={17} /> Broadcast Notification</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium text-navy mb-1">Audience</label>
            <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className={inputCls}>
              <option value="all">All users</option><option value="families">Families only</option>
              <option value="volunteers">Volunteers only</option><option value="pending_volunteers">Pending volunteers</option>
            </select></div>
          <div><label className="block text-sm font-medium text-navy mb-1">Subject</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} placeholder="Notification subject" /></div>
          <div className="sm:col-span-2"><label className="block text-sm font-medium text-navy mb-1">Message</label>
            <textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={inputCls} placeholder="Write the notification…" /></div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={send} disabled={sending || !form.title || !form.message}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg">
            <Bell size={15} /> {sending ? 'Sending…' : 'Send Notification'}
          </button>
          {sentMsg && <span className="text-sm text-slate-600">{sentMsg}</span>}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-navy">Notification History</h3>
          <div className="w-64"><SearchBar value={query} onChange={setQuery} placeholder="Search…" /></div>
        </div>
        {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={filtered} />}
      </div>
    </div>
  )
}

interface SystemSettings {
  app_env: string
  match_threshold: number
  match_top_k: number
  max_upload_size_mb: number
  found_data_retention_days: number
  smtp_enabled: boolean
  cors_origins: string[]
}

interface PurgeResult {
  retention_days: number
  reports_purged: number
  photos_deleted: number
  embeddings_deleted: number
}

export function SystemSettingsPage() {
  const [settings, setSettings] = useState<SystemSettings | null>(null)
  const [purging, setPurging] = useState(false)
  const [purgeResult, setPurgeResult] = useState<PurgeResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<SystemSettings>('/admin/system-settings')
      .then((r) => setSettings(r.data))
      .catch(() => setError('Failed to load system settings'))
  }, [])

  const runPurge = async () => {
    setPurging(true); setError(null); setPurgeResult(null)
    try {
      const { data } = await api.post<PurgeResult>('/admin/retention/purge')
      setPurgeResult(data)
    } catch {
      setError('Retention purge failed')
    } finally {
      setPurging(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><Settings size={17} /> System Configuration</h3>
        <p className="text-xs text-slate-500 mb-4">Values are set via environment variables — shown read-only.</p>
        <div className="space-y-3 text-sm">
          {[
            ['Environment', settings?.app_env],
            ['Match similarity threshold', settings ? settings.match_threshold.toFixed(2) : null],
            ['Max match candidates (top-K)', settings?.match_top_k],
            ['Max upload size (MB)', settings?.max_upload_size_mb],
            ['SMTP email', settings ? (settings.smtp_enabled ? 'configured' : 'not configured (dev mode)') : null],
            ['Allowed origins', settings?.cors_origins.join(', ')],
          ].map(([k, v]) => (
            <div key={k as string} className="flex justify-between border-b border-slate-100 pb-3">
              <span className="text-slate-600">{k}</span>
              <span className="font-medium text-navy">{settings ? v : '…'}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><Database size={17} /> Data & Retention</h3>
        <p className="text-xs text-slate-500 mb-4">
          Found-person photos and facial embeddings are biometric data. Terminal reports older than{' '}
          <strong>{settings?.found_data_retention_days ?? '…'} days</strong> have their photo and
          embeddings purged; report metadata is retained for audit. Pending-verification reports are
          never purged.
        </p>
        <button
          onClick={runPurge}
          disabled={purging}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg"
        >
          <Save size={15} /> {purging ? 'Running…' : 'Run retention purge now'}
        </button>
        {purgeResult && (
          <p className="mt-3 text-sm text-slate-600">
            Purged {purgeResult.reports_purged} report(s): {purgeResult.photos_deleted} photo(s),{' '}
            {purgeResult.embeddings_deleted} embedding(s) deleted (retention: {purgeResult.retention_days} days).
          </p>
        )}
      </div>
    </div>
  )
}

export function ActivityLogsPage() {
  const [rows, setRows] = useState<AdminActivityLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<AdminActivityLog[]>('/admin/activity-logs?limit=200')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const columns: Column<AdminActivityLog>[] = [
    { key: 'created_at', header: 'Timestamp', render: (r) => r.created_at.slice(0, 19).replace('T', ' ') },
    { key: 'user_id', header: 'User', render: (r) => (r.user_id ? `#${r.user_id}` : 'system') },
    { key: 'action', header: 'Action' },
    { key: 'entity', header: 'Entity' },
    { key: 'entity_id', header: 'Reference', render: (r) => r.entity_id ?? '—' },
  ]
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-100 flex items-center gap-2">
        <ScrollText size={17} className="text-slate-500" />
        <h3 className="font-semibold text-navy">System Activity Logs</h3>
      </div>
      {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={rows} />}
    </div>
  )
}
