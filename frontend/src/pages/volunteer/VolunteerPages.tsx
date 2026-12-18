import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
} from 'recharts'
import {
  FileImage, Loader, GitCompareArrows, CheckCircle2, Bell,
  UploadCloud, MapPin, CalendarDays, ArrowRight, ScanSearch, HandHelping,
  Mail, BadgeCheck, User, Settings2, AlertCircle, Search, ShieldCheck,
  Clock, Phone, X, Eye,
} from 'lucide-react'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ImageUploader } from '../../components/ui/ImageUploader'
import { AuthImage } from '../../components/ui/AuthImage'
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

const STATUS_COLORS: Record<string, string> = {
  Processing: '#f59e0b',
  'Pending Verification': '#6366f1',
  'Potential Match': '#8b5cf6',
  'Under Review': '#0ea5e9',
  Approved: '#10b981',
  Rejected: '#f43f5e',
  'No Match': '#64748b',
}

const statCards = [
  { key: 'reports', label: 'Total Reports', icon: FileImage, chip: 'bg-blue-50 text-blue-600', value: (r: number) => r },
  { key: 'processing', label: 'Processing', icon: Loader, chip: 'bg-amber-50 text-amber-600', value: (r: number) => r },
  { key: 'potential', label: 'Potential Matches', icon: GitCompareArrows, chip: 'bg-violet-50 text-violet-600', value: (r: number) => r },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600', value: (r: number) => r },
] as const

export function VolunteerDashboard() {
  const { reports, matches, notifications, loading } = useVolunteerData()
  const { user } = useAuth()
  const firstName = user?.name?.split(' ')[0] ?? 'there'
  const processing = reports.filter((r) => r.status === 'Processing').length
  const potential = matches.filter((m) => ['Pending Verification', 'Potential Match', 'Under Review'].includes(m.status)).length
  const completed = reports.filter((r) => ['Approved', 'Rejected', 'No Match'].includes(r.status)).length
  const stats = { reports: reports.length, processing, potential, completed }

  const statusBreakdown = (() => {
    const counts = new Map<string, number>()
    reports.forEach((r) => counts.set(r.status, (counts.get(r.status) ?? 0) + 1))
    return [...counts.entries()]
      .map(([name, value]) => ({ name, value, color: STATUS_COLORS[name] ?? '#94a3b8' }))
      .sort((a, b) => b.value - a.value)
  })()
  const totalReports = reports.length || 1

  const recentReports = [...reports].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5)
  const unread = notifications.filter((n) => !n.read).length

  if (loading) return <LoadingSpinner />
  return (
    <div className="space-y-6">
      {/* Hero strip */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy via-[#16213e] to-blue-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute -top-24 -right-16 w-64 h-64 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 w-52 h-52 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-blue-200 text-[11px] font-semibold px-3 py-1 rounded-full mb-3">
              <ScanSearch size={12} /> Volunteer Portal
            </span>
            <h2 className="font-display font-bold text-xl sm:text-2xl">Welcome back, {firstName} — every report can bring someone home.</h2>
            <p className="text-slate-300 text-sm mt-1.5">
              {potential > 0
                ? `You have ${potential} potential match${potential === 1 ? '' : 'es'} in progress.`
                : processing > 0
                  ? `${processing} report${processing === 1 ? ' is' : 's are'} still processing.`
                  : 'No active reports right now — upload a found-person photo to get started.'}
            </p>
          </div>
          <div className="flex gap-2.5 shrink-0">
            <Link to="/volunteer/upload" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-600/30 transition-all hover:-translate-y-0.5">
              <UploadCloud size={16} /> Upload Found Person
            </Link>
            <Link to="/volunteer/reports" className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all hover:-translate-y-0.5">
              My Reports <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <div
            key={s.key}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-all animate-fade-up"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{s.label}</p>
                <p className="font-display font-bold text-3xl text-navy mt-2">{stats[s.key as keyof typeof stats]}</p>
              </div>
              <span className={`p-2.5 rounded-xl ${s.chip} transition-transform hover:scale-110`}>
                <s.icon size={20} />
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Report status donut */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '180ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-navy">Report Status</h3>
              <p className="text-xs text-slate-400 mt-0.5">Breakdown of your found-person reports</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{reports.length} total</span>
          </div>
          <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="h-56 w-56 shrink-0">
              {statusBreakdown.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusBreakdown} dataKey="value" nameKey="name" innerRadius={58} outerRadius={85} paddingAngle={3} strokeWidth={0}>
                      {statusBreakdown.map((s) => <Cell key={s.name} fill={s.color} />)}
                    </Pie>
                    <Tooltip
                      formatter={(v, name) => [`${v ?? 0} report${v === 1 ? '' : 's'}`, String(name)]}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <FileImage size={36} className="mb-2 opacity-50" />
                  <p className="text-sm">No reports yet</p>
                </div>
              )}
            </div>
            <div className="flex-1 w-full space-y-2.5">
              {statusBreakdown.map((s) => (
                <div key={s.name} className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="text-sm text-slate-600 flex-1 truncate">{s.name}</span>
                  <span className="text-sm font-semibold text-navy">{s.value}</span>
                  <span className="text-xs text-slate-400 w-11 text-right">{((s.value / totalReports) * 100).toFixed(0)}%</span>
                </div>
              ))}
              {!statusBreakdown.length && (
                <p className="text-sm text-slate-400">Submit your first found-person report to see the breakdown here.</p>
              )}
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col animate-fade-up" style={{ animationDelay: '240ms' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-navy flex items-center gap-2">
              <span className="relative">
                <Bell size={16} className="text-blue-600" />
                {unread > 0 && <span className="absolute -top-1.5 -right-1.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />}
              </span>
              Notifications
            </h3>
            <Link to="/volunteer/notifications" className="text-xs font-semibold text-blue-600 hover:text-blue-700">View all</Link>
          </div>
          <div className="mt-4 space-y-2.5 flex-1">
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className={`p-3 rounded-xl text-sm border transition-colors ${n.read ? 'bg-slate-50 border-slate-100' : 'bg-blue-50/60 border-blue-100'}`}>
                <p className="font-semibold text-navy">{n.title}</p>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
              </div>
            ))}
            {!notifications.length && (
              <p className="text-sm text-slate-400 py-6 text-center">No notifications yet.</p>
            )}
          </div>
          <Link
            to="/volunteer/upload"
            className="mt-4 flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
          >
            <UploadCloud size={16} /> Upload Found Person
          </Link>
        </div>
      </div>

      {/* Recent reports */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '300ms' }}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-navy">Recent Reports</h3>
            <p className="text-xs text-slate-400 mt-0.5">Your latest found-person submissions</p>
          </div>
          <Link to="/volunteer/reports" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
            View all <ArrowRight size={13} />
          </Link>
        </div>
        <div className="mt-4 divide-y divide-slate-100">
          {recentReports.map((r) => (
            <Link key={r.id} to="/volunteer/reports" className="flex items-center gap-4 py-3.5 group">
              <span className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileImage size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-navy truncate">{r.report_id}</p>
                <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                  <MapPin size={11} className="shrink-0" /> <span className="truncate">{r.found_location}</span>
                  <span className="text-slate-300">·</span>
                  <CalendarDays size={11} className="shrink-0" /> {r.found_date}
                </p>
              </div>
              <StatusBadge status={r.status} />
              <ArrowRight size={15} className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          ))}
          {!recentReports.length && (
            <div className="py-10 text-center">
              <FileImage size={36} className="mx-auto text-slate-300 mb-3" />
              <p className="text-sm text-slate-500 font-medium">No reports yet</p>
              <p className="text-xs text-slate-400 mt-1">Upload a photo of a found person to start helping.</p>
              <Link to="/volunteer/upload" className="mt-4 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all">
                <UploadCloud size={15} /> Upload Found Person
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function VolunteerProfilePage() {
  const { user } = useAuth()
  if (!user) return <LoadingSpinner />

  const initials = user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  const infoRows: [string, React.ReactNode][] = [
    ['Display Name', <span key="n" className="font-semibold text-navy">{user.name}</span>],
    ['Email', <span key="e" className="text-slate-700">{user.email}</span>],
    ['Role', <span key="r" className="inline-flex items-center gap-1.5 text-slate-700"><HandHelping size={13} className="text-blue-500" /> Volunteer</span>],
    ['Account Status', <StatusBadge key="s" status={user.status} />],
    ['User ID', <span key="i" className="font-mono text-xs text-slate-500">#{user.id}</span>],
  ]

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header card */}
      <div className="relative overflow-hidden rounded-2xl bg-navy text-white p-6 sm:p-7 animate-fade-up">
        <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-xl font-bold shadow-lg shadow-blue-600/40 shrink-0 ring-4 ring-white/10">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display font-bold text-xl truncate">{user.name}</h2>
            <p className="text-blue-300 text-sm truncate flex items-center gap-1.5 mt-0.5">
              <Mail size={13} /> {user.email}
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-blue-200 text-xs font-semibold px-3 py-1.5 rounded-full shrink-0">
            <BadgeCheck size={13} /> Volunteer Account
          </span>
        </div>
      </div>

      {/* Info card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 animate-fade-up" style={{ animationDelay: '60ms' }}>
        <h3 className="font-display font-semibold text-navy flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><User size={15} /></span>
          Account Details
        </h3>
        <p className="text-xs text-slate-400 mt-2">Verified volunteer profile used across the FaceTrace platform.</p>
        <dl className="mt-5 grid sm:grid-cols-2 gap-x-6 gap-y-4">
          {infoRows.map(([k, v]) => (
            <div key={k} className="bg-slate-50/70 border border-slate-100 rounded-xl px-4 py-3">
              <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">{k}</dt>
              <dd className="text-sm mt-1">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-xs text-slate-400">Need to update your details?</p>
          <Link
            to="/volunteer/settings"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
          >
            <Settings2 size={15} /> Edit in Settings
          </Link>
        </div>
      </div>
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
  const inputCls = 'w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all'

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 animate-fade-up">
        <span className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/30">
          <UploadCloud size={22} />
        </span>
        <div>
          <h2 className="font-display font-bold text-xl text-navy">Upload Found Person</h2>
          <p className="text-sm text-slate-500">Submit a sighting — AI screening, family verification.</p>
        </div>
      </div>

      {/* Privacy note */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-800 animate-fade-up" style={{ animationDelay: '40ms' }}>
        <ScanSearch size={18} className="shrink-0 mt-0.5 text-blue-600" />
        <p>
          The photo is processed by <strong>MTCNN face detection</strong> and <strong>FaceNet embedding extraction</strong>.
          Potential matches go to the family for verification — similarity scores never confirm identity, and private details stay hidden until approval.
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2 animate-fade-up">
          <AlertCircle size={16} className="shrink-0" /> {error}
        </p>
      )}

      <form
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-6 animate-fade-up"
        style={{ animationDelay: '80ms' }}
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
        {/* Photo */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
            Photograph <span className="text-blue-600">*</span>
          </label>
          <ImageUploader label="Upload found-person photo" onFileSelect={setPhoto} />
        </div>

        {/* Location + date */}
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Found Location <span className="text-blue-600">*</span>
            </label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input required value={form.found_location} onChange={set('found_location')} className={inputCls} placeholder="e.g. Bus terminal, Gate B" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Found Date <span className="text-blue-600">*</span>
            </label>
            <div className="relative">
              <CalendarDays size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input required type="date" value={form.found_date} onChange={set('found_date')} className={inputCls} />
            </div>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
            Description <span className="text-blue-600">*</span>
          </label>
          <textarea
            required rows={4} value={form.description} onChange={set('description')} className={`${inputCls} pl-4 resize-none`}
            placeholder="Apparent age, clothing, condition, circumstances…"
          />
          <p className="mt-1.5 text-xs text-slate-500">The more detail you provide, the better the AI can assist — but only families confirm a match.</p>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500 hidden sm:block">Reports are reviewed by the matching pipeline automatically.</p>
          <button
            type="submit"
            disabled={processing}
            className="group ml-auto inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
          >
            {processing ? <Loader size={16} className="animate-spin" /> : <UploadCloud size={16} className="transition-transform group-hover:scale-110" />}
            {processing ? 'Submitting…' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  )
}

const REPORT_FILTERS = ['All', 'Processing', 'Approved', 'Rejected', 'No Match'] as const

export function FoundPersonReportsPage() {
  const [rows, setRows] = useState<ApiReport[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<(typeof REPORT_FILTERS)[number]>('All')
  const [query, setQuery] = useState('')
  const [viewing, setViewing] = useState<ApiReport | null>(null)

  useEffect(() => {
    api.get<ApiReport[]>('/volunteer/found-reports')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const filtered = rows
    .filter((r) => filter === 'All' || r.status === filter)
    .filter((r) =>
      !query ||
      r.report_id.toLowerCase().includes(query.toLowerCase()) ||
      r.found_location.toLowerCase().includes(query.toLowerCase())
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))

  const counts = REPORT_FILTERS.reduce<Record<string, number>>((acc, f) => {
    acc[f] = f === 'All' ? rows.length : rows.filter((r) => r.status === f).length
    return acc
  }, {})

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
        <div className="flex items-center gap-4">
          <span className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/30">
            <FileImage size={22} />
          </span>
          <div>
            <h2 className="font-display font-bold text-xl text-navy">My Reports</h2>
            <p className="text-sm text-slate-500">
              {rows.length} report{rows.length === 1 ? '' : 's'} submitted · {counts['Processing'] ?? 0} processing
            </p>
          </div>
        </div>
        <Link
          to="/volunteer/upload"
          className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5 self-start sm:self-auto"
        >
          <UploadCloud size={16} className="transition-transform group-hover:scale-110" /> New Report
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 animate-fade-up" style={{ animationDelay: '40ms' }}>
        <div className="flex gap-1.5 bg-white border border-slate-200 rounded-xl p-1 shadow-sm overflow-x-auto">
          {REPORT_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                filter === f ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-navy hover:bg-slate-100'
              }`}
            >
              {f} <span className={filter === f ? 'text-blue-200' : 'text-slate-400'}>({counts[f]})</span>
            </button>
          ))}
        </div>
        <div className="relative sm:ml-auto">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reports…"
            className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Report list */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-1/4 mb-3" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-16 text-center animate-fade-up">
          <span className="inline-flex p-4 rounded-2xl bg-slate-100 text-slate-400 mb-4"><FileImage size={28} /></span>
          <p className="font-display font-semibold text-navy">No reports found</p>
          <p className="text-sm text-slate-500 mt-1">
            {query || filter !== 'All' ? 'Try a different filter or search term.' : 'Upload a photo of a found person to get started.'}
          </p>
          {!query && filter === 'All' && (
            <Link to="/volunteer/upload" className="mt-5 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all">
              <UploadCloud size={15} /> Upload Found Person
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden animate-fade-up" style={{ animationDelay: '80ms' }}>
          {filtered.map((r) => (
            <div key={r.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 px-5 sm:px-6 py-4 hover:bg-slate-50/70 transition-colors">
              {r.has_photo ? (
                <AuthImage
                  path={`/volunteer/found-reports/${r.id}/photo`}
                  alt={r.report_id}
                  className="h-11 w-11 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <span className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <FileImage size={20} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <p className="text-sm font-bold text-navy">{r.report_id}</p>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1 flex-wrap">
                  <MapPin size={11} className="shrink-0" /> <span className="truncate max-w-[220px]">{r.found_location}</span>
                  <span className="text-slate-300">·</span>
                  <CalendarDays size={11} className="shrink-0" /> {r.found_date}
                  <span className="text-slate-300">·</span>
                  Submitted {r.created_at.slice(0, 10)}
                </p>
                {r.description && <p className="text-xs text-slate-400 mt-1 line-clamp-1">{r.description}</p>}
              </div>
              <div className="flex items-center gap-4 shrink-0">
                {r.has_photo && (
                  <button
                    onClick={() => setViewing(r)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 px-3.5 py-2 rounded-xl transition-colors"
                  >
                    <Eye size={14} /> View
                  </button>
                )}
                <Link
                  to="/volunteer/matches"
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  View matches <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <p className="text-xs text-slate-400 text-center">Showing {filtered.length} of {rows.length} reports</p>
      )}

      {/* Photo viewer modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 backdrop-blur-sm p-4" onClick={() => setViewing(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="bg-navy text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold">{viewing.report_id}</h3>
                <p className="text-blue-300 text-xs mt-0.5 flex items-center gap-1.5">
                  <MapPin size={11} /> {viewing.found_location} · {viewing.found_date}
                </p>
              </div>
              <button onClick={() => setViewing(null)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="p-4">
              <AuthImage
                path={`/volunteer/found-reports/${viewing.id}/photo`}
                alt={viewing.report_id}
                className="w-full max-h-[60vh] object-contain rounded-xl bg-slate-50 border border-slate-200"
              />
              {viewing.description && (
                <p className="text-sm text-slate-600 mt-4 leading-relaxed">{viewing.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function simColor(similarity: number) {
  const pct = similarity * 100
  if (pct >= 80) return { bar: 'bg-emerald-500', text: 'text-emerald-600', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  if (pct >= 60) return { bar: 'bg-blue-500', text: 'text-blue-600', chip: 'bg-blue-50 text-blue-700 border-blue-200' }
  return { bar: 'bg-amber-500', text: 'text-amber-600', chip: 'bg-amber-50 text-amber-700 border-amber-200' }
}

const MATCH_FILTERS = ['All', 'Pending Verification', 'Potential Match', 'Under Review', 'Approved', 'Rejected'] as const

export function AIMatchingResultsPage() {
  const { matches, loading } = useVolunteerData()
  const [filter, setFilter] = useState<(typeof MATCH_FILTERS)[number]>('All')

  const filtered = matches
    .filter((m) => filter === 'All' || m.status === filter)
    .sort((a, b) => b.similarity - a.similarity)

  const counts = MATCH_FILTERS.reduce<Record<string, number>>((acc, f) => {
    acc[f] = f === 'All' ? matches.length : matches.filter((m) => m.status === f).length
    return acc
  }, {})

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 animate-fade-up">
        <span className="p-3 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-lg shadow-violet-600/30">
          <GitCompareArrows size={22} />
        </span>
        <div>
          <h2 className="font-display font-bold text-xl text-navy">AI Matching Results</h2>
          <p className="text-sm text-slate-500">{matches.length} candidate{matches.length === 1 ? '' : 's'} across your reports</p>
        </div>
      </div>

      {/* Privacy banner */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-800 animate-fade-up" style={{ animationDelay: '40ms' }}>
        <ShieldCheck size={18} className="shrink-0 mt-0.5 text-blue-600" />
        <p>
          Results are ranked by <strong>cosine similarity</strong>. Candidates are labelled <strong>potential matches</strong> —
          identity is confirmed only after family verification. Private details remain hidden until approval.
        </p>
      </div>

      {/* Filters */}
      <div className="flex gap-1.5 bg-white border border-slate-200 rounded-xl p-1 shadow-sm overflow-x-auto w-fit max-w-full animate-fade-up" style={{ animationDelay: '80ms' }}>
        {MATCH_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              filter === f ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-navy hover:bg-slate-100'
            }`}
          >
            {f} <span className={filter === f ? 'text-blue-200' : 'text-slate-400'}>({counts[f]})</span>
          </button>
        ))}
      </div>

      {/* Match cards */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-1/4 mb-3" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-16 text-center animate-fade-up">
          <span className="inline-flex p-4 rounded-2xl bg-slate-100 text-slate-400 mb-4"><GitCompareArrows size={28} /></span>
          <p className="font-display font-semibold text-navy">No matches yet</p>
          <p className="text-sm text-slate-500 mt-1">
            {filter === 'All' ? 'Submit a found-person report to generate candidates.' : 'No matches with this status.'}
          </p>
          {filter === 'All' && (
            <Link to="/volunteer/upload" className="mt-5 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all">
              <UploadCloud size={15} /> Upload Found Person
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m, i) => {
            const pct = Math.round(m.similarity * 1000) / 10
            const colors = simColor(m.similarity)
            return (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-all animate-fade-up"
                style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <p className="text-sm font-bold text-navy">{m.match_id}</p>
                      <StatusBadge status={m.status} />
                      {m.quality_warnings && m.quality_warnings.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                          <AlertCircle size={10} /> Quality warning
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <FileImage size={11} className="shrink-0" />
                      Report: <span className="font-medium text-slate-600">{m.report_ref ?? `#${m.found_report_id}`}</span>
                      <span className="text-slate-300">·</span>
                      <CalendarDays size={11} className="shrink-0" /> {m.created_at.slice(0, 10)}
                      {m.model_version && <><span className="text-slate-300">·</span><span className="font-mono text-[10px] text-slate-400">{m.model_version}</span></>}
                    </p>
                  </div>
                  <div className="sm:w-56 shrink-0">
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Similarity</span>
                      <span className={`text-lg font-bold font-display ${colors.text}`}>{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${colors.bar} transition-all`} style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 text-right">
                      distance {m.euclidean_distance?.toFixed(3) ?? '—'}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-navy text-white px-6 py-5 flex items-start justify-between">
          <div>
            <h3 className="font-display font-bold text-lg">Released Contact Information</h3>
            <p className="text-blue-300 text-xs mt-1">Family-approved · access is audit-logged</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {loading ? (
          <div className="p-6"><LoadingSpinner /></div>
        ) : error ? (
          <p className="m-6 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" /> {error}
          </p>
        ) : info ? (
          <dl className="px-6 py-5 space-y-4 text-sm">
            <div className="pb-4 border-b border-slate-100">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Reporting Family</p>
              <p className="font-bold text-navy text-base">{info.family_name ?? '—'}</p>
              {info.family_phone && <p className="text-slate-600 mt-0.5 flex items-center gap-1.5"><Phone size={12} /> {info.family_phone}</p>}
              {info.family_address && <p className="text-slate-500 text-xs mt-0.5 flex items-center gap-1.5"><MapPin size={12} /> {info.family_address}</p>}
            </div>
            {([
              ['Match', info.match_id],
              ['Candidate name', info.candidate_name],
              ['Family contact', info.contact_info],
              ['Last seen', `${info.last_seen_location} · ${info.missing_date}`],
            ] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide shrink-0 pt-0.5">{k}</dt>
                <dd className="font-medium text-navy text-right">{v}</dd>
              </div>
            ))}
            <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-emerald-500" /> This access has been recorded in the audit log.
            </p>
          </dl>
        ) : null}
      </div>
    </div>
  )
}

export function MatchStatusPage() {
  const { matches, loading } = useVolunteerData()
  const [releasedFor, setReleasedFor] = useState<ApiMatch | null>(null)
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All')

  const isPending = (m: ApiMatch) => ['Pending Verification', 'Potential Match', 'Under Review'].includes(m.status)
  const FILTERS = [
    { key: 'All' as const, test: () => true },
    { key: 'Pending' as const, test: isPending },
    { key: 'Approved' as const, test: (m: ApiMatch) => m.status === 'Approved' },
    { key: 'Rejected' as const, test: (m: ApiMatch) => m.status === 'Rejected' },
  ]
  const filtered = matches.filter(FILTERS.find((f) => f.key === filter)!.test)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  const counts = {
    All: matches.length,
    Pending: matches.filter(isPending).length,
    Approved: matches.filter((m) => m.status === 'Approved').length,
    Rejected: matches.filter((m) => m.status === 'Rejected').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 animate-fade-up">
        <span className="p-3 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-lg shadow-sky-600/30">
          <Clock size={22} />
        </span>
        <div>
          <h2 className="font-display font-bold text-xl text-navy">Match Status Tracking</h2>
          <p className="text-sm text-slate-500">{matches.length} match{matches.length === 1 ? '' : 'es'} · track family decisions</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-1.5 bg-white border border-slate-200 rounded-xl p-1 shadow-sm w-fit animate-fade-up" style={{ animationDelay: '40ms' }}>
        {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filter === f ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-navy hover:bg-slate-100'
            }`}
          >
            {f} <span className={filter === f ? 'text-blue-200' : 'text-slate-400'}>({counts[f]})</span>
          </button>
        ))}
      </div>

      {/* Status rows */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-1/4 mb-3" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-16 text-center animate-fade-up">
          <span className="inline-flex p-4 rounded-2xl bg-slate-100 text-slate-400 mb-4"><Clock size={28} /></span>
          <p className="font-display font-semibold text-navy">No matches to track</p>
          <p className="text-sm text-slate-500 mt-1">
            {filter === 'All' ? 'Matches appear here once the AI pipeline processes your reports.' : `No ${filter.toLowerCase()} matches.`}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden animate-fade-up" style={{ animationDelay: '80ms' }}>
          {filtered.map((m) => {
            const pct = Math.round(m.similarity * 1000) / 10
            const colors = simColor(m.similarity)
            const isApproved = m.status === 'Approved'
            return (
              <div key={m.id} className="flex flex-col lg:flex-row lg:items-center gap-4 px-5 sm:px-6 py-5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <p className="text-sm font-bold text-navy">{m.match_id}</p>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <FileImage size={11} className="shrink-0" />
                    Report: <span className="font-medium text-slate-600">{m.report_ref ?? `#${m.found_report_id}`}</span>
                    <span className="text-slate-300">·</span>
                    <CalendarDays size={11} className="shrink-0" /> {m.created_at.slice(0, 10)}
                  </p>
                  {/* mini similarity bar */}
                  <div className="mt-2.5 flex items-center gap-2 max-w-xs">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${colors.bar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                    <span className={`text-[11px] font-bold ${colors.text}`}>{pct}%</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Similarity</p>
                    <p className={`text-sm font-bold ${colors.text}`}>{pct}%</p>
                  </div>
                  {isApproved && (
                    <button
                      onClick={() => setReleasedFor(m)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-colors"
                    >
                      <BadgeCheck size={14} /> Released info
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <p className="text-xs text-slate-400 text-center">Showing {filtered.length} of {matches.length} matches</p>
      )}

      {releasedFor && <ReleasedInfoModal match={releasedFor} onClose={() => setReleasedFor(null)} />}
    </div>
  )
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return iso.slice(0, 10)
}

export function VolunteerNotificationsPage() {
  const { notifications, loading, refresh } = useVolunteerData()
  const [markingAll, setMarkingAll] = useState(false)
  const unread = notifications.filter((n) => !n.read).length

  const markRead = async (id: number) => {
    await api.post(`/notifications/${id}/read`)
    refresh()
  }
  const markAll = async () => {
    setMarkingAll(true)
    try {
      await api.post('/notifications/read-all')
      refresh()
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
        <div className="flex items-center gap-4">
          <span className="relative p-3 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-600/30">
            <Bell size={22} />
            {unread > 0 && (
              <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </span>
          <div>
            <h2 className="font-display font-bold text-xl text-navy">Notifications</h2>
            <p className="text-sm text-slate-500">
              {unread > 0 ? `${unread} unread · updates on your reports and matches` : 'All caught up — no unread notifications'}
            </p>
          </div>
        </div>
        {unread > 0 && (
          <button
            onClick={markAll}
            disabled={markingAll}
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-4 py-2 rounded-xl transition-colors self-start sm:self-auto disabled:opacity-50"
          >
            {markingAll ? <Loader size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
            Mark all read
          </button>
        )}
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex gap-4 animate-pulse">
              <div className="h-11 w-11 rounded-full bg-slate-200 shrink-0" />
              <div className="flex-1 bg-white rounded-2xl border border-slate-200 p-4">
                <div className="h-4 bg-slate-200 rounded w-1/3 mb-2" />
                <div className="h-3 bg-slate-100 rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-16 text-center animate-fade-up">
          <span className="inline-flex p-4 rounded-2xl bg-slate-100 text-slate-400 mb-4"><Bell size={28} /></span>
          <p className="font-display font-semibold text-navy">No notifications yet</p>
          <p className="text-sm text-slate-500 mt-1">We'll notify you when your reports are processed or matches are found.</p>
        </div>
      ) : (
        <div className="relative animate-fade-up" style={{ animationDelay: '60ms' }}>
          {/* rail */}
          <div className="absolute left-[22px] top-3 bottom-3 w-px bg-gradient-to-b from-blue-200 via-slate-200 to-transparent" />
          <div className="space-y-4">
            {notifications.map((n) => {
              const isMatch = n.type === 'match' || /match/i.test(n.title)
              const nodeCls = n.read
                ? 'bg-slate-200 text-slate-500'
                : isMatch
                  ? 'bg-blue-600 text-white'
                  : 'bg-emerald-500 text-white'
              return (
                <button
                  key={n.id}
                  onClick={() => !n.read && markRead(n.id)}
                  className={`relative flex gap-4 w-full text-left group ${!n.read ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  {/* node */}
                  <span className={`relative z-10 h-11 w-11 rounded-full flex items-center justify-center shrink-0 ring-4 ring-slate-50 transition-colors ${nodeCls}`}>
                    {isMatch ? <GitCompareArrows size={18} /> : <Bell size={18} />}
                    {!n.read && <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-white animate-pulse" />}
                  </span>
                  {/* card */}
                  <div className={`flex-1 rounded-2xl border p-4 transition-all ${
                    n.read
                      ? 'bg-white border-slate-200'
                      : 'bg-blue-50/50 border-blue-200 shadow-sm group-hover:shadow-md group-hover:-translate-y-0.5'
                  }`}>
                    <div className="flex items-start justify-between gap-3">
                      <p className={`text-sm ${n.read ? 'font-semibold text-slate-700' : 'font-bold text-navy'}`}>{n.title}</p>
                      <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap pt-0.5">{timeAgo(n.created_at)}</span>
                    </div>
                    <p className={`text-sm mt-1 leading-relaxed ${n.read ? 'text-slate-600' : 'text-slate-700'}`}>{n.message}</p>
                    {!n.read && <p className="text-[11px] font-semibold text-blue-500 mt-2">Tap to mark read</p>}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function VolunteerAccountSettingsPage() {
  return <AccountSettings role="volunteer" />
}
