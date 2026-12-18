import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import {
  FileImage, Loader, GitCompareArrows, CheckCircle2, Bell,
  UploadCloud, Save,
} from 'lucide-react'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { ImageUploader } from '../../components/ui/ImageUploader'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { api } from '../../services/api'
import { errMsg } from '../../utils/errors'
import { AccountSettings } from '../../components/AccountSettings'
import { useAuth } from '../../contexts/AuthContext'
import type { ApiMatch } from '../family/MatchPages'

interface ApiReport {
  id: number
  report_id: string
  found_location: string
  found_date: string
  description: string
  status: string
  has_photo: boolean
  created_at: string
}

interface ApiNotification {
  id: number
  title: string
  message: string
  type: string
  read: boolean
  created_at: string
}

interface ReleasedInfo {
  match_id: string
  candidate_name: string
  contact_info: string
  last_seen_location: string
  missing_date: string
  family_name: string | null
  family_phone: string | null
  family_address: string | null
  approved_at: string | null
}

function useVolunteerData() {
  const [reports, setReports] = useState<ApiReport[]>([])
  const [matches, setMatches] = useState<ApiMatch[]>([])
  const [notifications, setNotifications] = useState<ApiNotification[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = () => {
    setLoading(true)
    Promise.all([
      api.get<ApiReport[]>('/volunteer/found-reports'),
      api.get<ApiMatch[]>('/matching/results'),
      api.get<ApiNotification[]>('/notifications'),
    ])
      .then(([r, m, n]) => { setReports(r.data); setMatches(m.data); setNotifications(n.data) })
      .catch(() => undefined)
      .finally(() => setLoading(false))
  }
  useEffect(refresh, [])
  return { reports, matches, notifications, loading, refresh }
}

export function VolunteerDashboard() {
  const { reports, matches, notifications, loading } = useVolunteerData()
  const processing = reports.filter((r) => r.status === 'Processing').length
  const potential = matches.filter((m) => ['Pending Verification', 'Potential Match', 'Under Review'].includes(m.status)).length
  const completed = reports.filter((r) => ['Approved', 'Rejected', 'No Match'].includes(r.status)).length

  const monthlyStats = (() => {
    const counts = new Map<string, number>()
    matches.forEach((m) => {
      const month = m.created_at.slice(0, 7)
      counts.set(month, (counts.get(month) ?? 0) + 1)
    })
    return [...counts.entries()]
      .sort()
      .slice(-6)
      .map(([month, count]) => ({ month, matches: count }))
  })()

  if (loading) return <LoadingSpinner />
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Total Reports" value={reports.length} icon={FileImage} tone="primary" />
        <DashboardCard title="Processing" value={processing} icon={Loader} tone="amber" />
        <DashboardCard title="Potential Matches" value={potential} icon={GitCompareArrows} tone="purple" />
        <DashboardCard title="Completed" value={completed} icon={CheckCircle2} tone="green" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-navy">My Matching Activity</h3>
          <div className="h-60 mt-4">
            {monthlyStats.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="matches" stroke="#2563eb" fill="#2563eb33" name="Matches" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="h-full flex items-center justify-center text-sm text-slate-400">
                No matching activity yet — it appears here after your first report is processed.
              </p>
            )}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-navy flex items-center gap-2"><Bell size={16} /> Notifications</h3>
            <Link to="/volunteer/notifications" className="text-xs text-blue-600 hover:underline">View all</Link>
          </div>
          <div className="mt-4 space-y-3">
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className={`p-3 rounded-lg text-sm ${n.read ? 'bg-slate-50' : 'bg-blue-50'}`}>
                <p className="font-medium text-navy">{n.title}</p>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
              </div>
            ))}
          </div>
          <Link
            to="/volunteer/upload"
            className="mt-4 flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 rounded-lg"
          >
            <UploadCloud size={16} /> Upload Found Person
          </Link>
        </div>
      </div>
    </div>
  )
}

export function VolunteerProfilePage() {
  const { user } = useAuth()
  if (!user) return <LoadingSpinner />
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <div className="h-16 w-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-xl font-bold">
          {user.name.split(' ').map((p) => p[0]).join('')}
        </div>
        <div>
          <h3 className="font-semibold text-navy">{user.name}</h3>
          <p className="text-sm text-slate-500">Authorised Volunteer · {user.status}</p>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {[['Email', user.email], ['Role', 'Volunteer']].map(([k, v]) => (
          <div key={k}><p className="text-xs text-slate-500">{k}</p><p className="text-sm font-medium text-navy mt-0.5">{v}</p></div>
        ))}
      </div>
      <button className="mt-6 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg">
        <Save size={15} /> Save Changes
      </button>
    </div>
  )
}

export function UploadFoundPersonPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ found_location: '', found_date: '', description: '' })
  const [photo, setPhoto] = useState<File | null>(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value })
  const inputCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-3xl">
      <h3 className="font-semibold text-navy mb-1">Upload Found Person Report</h3>
      <p className="text-sm text-slate-500 mb-6">The photo is automatically processed by MTCNN face detection and FaceNet embedding extraction. Potential matches are sent to the family for verification — similarity scores never confirm identity.</p>
      {error && <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault()
          setProcessing(true); setError(null)
          try {
            const { data } = await api.post('/volunteer/found-reports', {
              found_location: form.found_location,
              found_date: form.found_date,
              description: form.description,
            })
            if (photo) {
              const fd = new FormData()
              fd.append('photo', photo)
              await api.post(`/volunteer/found-reports/${data.id}/photo`, fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
              })
            }
            navigate('/volunteer/reports')
          } catch (err) {
            setError(errMsg(err, 'Submission failed'))
          } finally {
            setProcessing(false)
          }
        }}
      >
        <div>
          <label className="block text-sm font-medium text-navy mb-1">Photograph *</label>
          <ImageUploader label="Upload found-person photo" onFileSelect={setPhoto} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Found Location *</label>
            <input required value={form.found_location} onChange={set('found_location')} className={inputCls} placeholder="e.g. Bus terminal, Gate B" />
          </div>
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Found Date *</label>
            <input required type="date" value={form.found_date} onChange={set('found_date')} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-navy mb-1">Description *</label>
          <textarea required rows={3} value={form.description} onChange={set('description')} className={inputCls} placeholder="Apparent age, clothing, condition, circumstances…" />
        </div>
        <button
          type="submit"
          disabled={processing}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-lg"
        >
          {processing ? <Loader size={16} className="animate-spin" /> : <UploadCloud size={16} />}
          {processing ? 'Submitting…' : 'Submit Report'}
        </button>
      </form>
    </div>
  )
}

export function FoundPersonReportsPage() {
  const [rows, setRows] = useState<ApiReport[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<ApiReport[]>('/volunteer/found-reports')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const columns: Column<ApiReport>[] = [
    { key: 'report_id', header: 'Report ID' },
    { key: 'found_location', header: 'Location' },
    { key: 'found_date', header: 'Date' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'created_at', header: 'Submitted', render: (r) => r.created_at.slice(0, 10) },
    {
      key: 'actions', header: '', render: () => (
        <Link to="/volunteer/matches" className="text-xs text-blue-600 hover:underline">View matches</Link>
      ),
    },
  ]
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-semibold text-navy">My Found-Person Reports</h3>
        <Link to="/volunteer/upload" className="text-sm text-blue-600 hover:underline">+ New report</Link>
      </div>
      {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={rows} />}
    </div>
  )
}

const matchColumns: Column<ApiMatch>[] = [
  { key: 'match_id', header: 'Match ID' },
  { key: 'report_ref', header: 'Report', render: (r) => r.report_ref ?? `#${r.found_report_id}` },
  { key: 'similarity', header: 'Similarity', render: (r) => `${(r.similarity * 100).toFixed(1)}%` },
  { key: 'euclidean_distance', header: 'Distance', render: (r) => r.euclidean_distance?.toFixed(3) ?? '—' },
  { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'created_at', header: 'Date', render: (r) => r.created_at.slice(0, 10) },
]

export function AIMatchingResultsPage() {
  const { matches, loading } = useVolunteerData()
  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        Results are ranked by cosine similarity. Candidates are labelled <strong>potential matches</strong> — identity is confirmed only after family verification. Private details remain hidden until approval.
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-5 border-b border-slate-100"><h3 className="font-semibold text-navy">AI Matching Results</h3></div>
        {loading ? <LoadingSpinner /> : (
          <DataTable columns={matchColumns} data={matches} emptyTitle="No matches yet" emptyDescription="Submit a found-person report to generate candidates." />
        )}
      </div>
    </div>
  )
}

function ReleasedInfoModal({ match, onClose }: { match: ApiMatch; onClose: () => void }) {
  const [info, setInfo] = useState<ReleasedInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<ReleasedInfo>(`/verification/${match.id}/released-info`)
      .then((r) => setInfo(r.data))
      .catch((err) => setError(errMsg(err, 'Unable to load released information')))
      .finally(() => setLoading(false))
  }, [match.id])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-semibold text-navy">Released Contact Information</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">×</button>
        </div>
        {loading ? <LoadingSpinner /> : error ? (
          <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>
        ) : info ? (
          <dl className="mt-4 space-y-3 text-sm">
            <div className="pb-3 border-b border-slate-100">
              <p className="text-xs text-slate-500 mb-1">Reporting Family</p>
              <p className="font-semibold text-navy">{info.family_name ?? '—'}</p>
              {info.family_phone && <p className="text-slate-600">{info.family_phone}</p>}
              {info.family_address && <p className="text-slate-500 text-xs">{info.family_address}</p>}
            </div>
            <div><dt className="text-xs text-slate-500">Match</dt><dd className="font-medium text-navy">{info.match_id}</dd></div>
            <div><dt className="text-xs text-slate-500">Candidate name</dt><dd className="font-medium text-navy">{info.candidate_name}</dd></div>
            <div><dt className="text-xs text-slate-500">Family contact</dt><dd className="font-medium text-navy">{info.contact_info}</dd></div>
            <div><dt className="text-xs text-slate-500">Last seen</dt><dd className="text-slate-700">{info.last_seen_location} · {info.missing_date}</dd></div>
            <p className="text-xs text-slate-400 pt-2">This access has been recorded in the audit log.</p>
          </dl>
        ) : null}
      </div>
    </div>
  )
}

export function MatchStatusPage() {
  const { matches, loading } = useVolunteerData()
  const [releasedFor, setReleasedFor] = useState<ApiMatch | null>(null)
  const columns: Column<ApiMatch>[] = [
    ...matchColumns,
    {
      key: 'actions', header: '', render: (r) => r.status === 'Approved' ? (
        <button onClick={() => setReleasedFor(r)} className="text-xs text-green-700 hover:underline font-medium">
          Released info
        </button>
      ) : null,
    },
  ]
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-5 border-b border-slate-100"><h3 className="font-semibold text-navy">Match Status Tracking</h3></div>
        {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={matches} />}
      </div>
      {releasedFor && <ReleasedInfoModal match={releasedFor} onClose={() => setReleasedFor(null)} />}
    </div>
  )
}

export function VolunteerNotificationsPage() {
  const { notifications, loading } = useVolunteerData()
  const markRead = async (id: number) => {
    await api.post(`/notifications/${id}/read`)
  }
  return loading ? <LoadingSpinner /> : notifications.length === 0 ? (
    <div className="bg-white rounded-xl border border-slate-200"><EmptyState icon={Bell} title="No notifications" /></div>
  ) : (
    <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
      {notifications.map((n) => (
        <button key={n.id} onClick={() => !n.read && markRead(n.id)} className="w-full text-left px-5 py-4 hover:bg-slate-50">
          <div className="flex items-center justify-between">
            <p className="font-medium text-navy text-sm">{n.title}</p>
            <span className="text-xs text-slate-400">{n.created_at.slice(0, 16).replace('T', ' ')}</span>
          </div>
          <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
        </button>
      ))}
    </div>
  )
}

export function VolunteerAccountSettingsPage() {
  return <AccountSettings role="volunteer" />
}
