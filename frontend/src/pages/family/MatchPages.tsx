import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2, XCircle, Eye, AlertTriangle,
  ThumbsUp, ThumbsDown, Bell, History,
} from 'lucide-react'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { ConfirmationModal } from '../../components/ui/ConfirmationModal'
import { SearchBar } from '../../components/ui/SearchBar'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { AuthImage } from '../../components/ui/AuthImage'
import { AccountSettings } from '../../components/AccountSettings'
import { api } from '../../services/api'
import { errMsg } from '../../utils/errors'

const rejectionReasons = [
  'Poor Lighting',
  'Blurred Image',
  'Face Angle Variation',
  'Low Resolution',
  'Different Facial Appearance',
  'Multiple Faces',
  'Incorrect Candidate',
  'Other',
] as const

export interface ApiMatch {
  id: number
  match_id: string
  missing_person_id: number
  missing_person_name: string | null
  found_report_id: number
  found_location: string | null
  found_date: string | null
  report_ref: string | null
  similarity: number
  euclidean_distance: number | null
  status: string
  quality_warnings: string[]
  model_version: string
  threshold: number
  ground_truth?: string | null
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

const PENDING = ['Pending Verification', 'Potential Match', 'Under Review']
const DECIDED = ['Approved', 'Rejected']

function useMatches() {
  const [matches, setMatches] = useState<ApiMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(() => {
    setLoading(true)
    api.get<ApiMatch[]>('/matching/results')
      .then((r) => setMatches(r.data))
      .catch(() => setError('Failed to load matches'))
      .finally(() => setLoading(false))
  }, [])
  useEffect(refresh, [refresh])
  return { matches, loading, error, refresh }
}

function matchColumns(onReview?: (m: ApiMatch) => void): Column<ApiMatch>[] {
  const cols: Column<ApiMatch>[] = [
    { key: 'match_id', header: 'Match ID' },
    { key: 'missing_person_name', header: 'Missing Person', render: (r) => r.missing_person_name ?? '—' },
    { key: 'similarity', header: 'Similarity', render: (r) => `${(r.similarity * 100).toFixed(1)}%` },
    { key: 'created_at', header: 'Detected', render: (r) => r.created_at.slice(0, 10) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]
  if (onReview) {
    cols.push({
      key: 'actions', header: '', render: (r) => (
        <button onClick={() => onReview(r)} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
          <Eye size={13} /> Review
        </button>
      ),
    })
  }
  return cols
}

export function PotentialMatchesPage() {
  const { matches, loading, error, refresh } = useMatches()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<ApiMatch | null>(null)
  const pending = matches.filter((m) => PENDING.includes(m.status))
  const filtered = pending.filter((m) =>
    [m.match_id, m.missing_person_name ?? '', m.report_ref ?? ''].join(' ').toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 flex gap-2">
        <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
        Similarity scores indicate potential matches only — they are not confirmed identities. Please review photographs carefully before deciding.
      </div>
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-5 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between">
          <h3 className="font-semibold text-navy">Potential Matches Awaiting Review</h3>
          <div className="w-64"><SearchBar value={query} onChange={setQuery} placeholder="Search matches…" /></div>
        </div>
        {loading ? <LoadingSpinner /> : (
          <DataTable columns={matchColumns(setSelected)} data={filtered} emptyTitle="No pending matches" emptyDescription="New potential matches will appear here for your review." />
        )}
      </div>

      {selected && (
        <MatchReviewModal match={selected} onClose={() => setSelected(null)} onDecided={() => { setSelected(null); refresh() }} />
      )}
    </div>
  )
}

function MatchReviewModal({ match, onClose, onDecided }: { match: ApiMatch; onClose: () => void; onDecided: () => void }) {
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null)
  const [reason, setReason] = useState('')
  const [comments, setComments] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setSubmitting(true); setError(null)
    try {
      if (decision === 'approve') {
        await api.post(`/verification/${match.id}/approve`)
      } else {
        await api.post(`/verification/${match.id}/reject`, { reason, comments: comments || null })
      }
      setConfirmOpen(false); onDecided()
    } catch (err) {
      setError(errMsg(err, 'Submission failed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 my-8">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-navy">Match Review — {match.match_id}</h3>
            <p className="text-sm text-slate-500">
              Similarity {(match.similarity * 100).toFixed(1)}% · Threshold {(match.threshold * 100).toFixed(0)}%
              {match.euclidean_distance != null && ` · Distance ${match.euclidean_distance.toFixed(3)}`}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">×</button>
        </div>

        {match.quality_warnings.length > 0 && (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
            <p className="font-medium flex items-center gap-1"><AlertTriangle size={14} /> Image quality warnings</p>
            <ul className="list-disc ml-5 mt-1">
              {match.quality_warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">Registered missing person</p>
            <AuthImage
              path={`/family/missing-persons/${match.missing_person_id}/photo`}
              alt="Missing person"
              className="h-44 w-full rounded-lg object-cover"
            />
            <p className="mt-1 text-sm font-medium text-navy">{match.missing_person_name}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">Found person photo (Report {match.report_ref ?? match.found_report_id})</p>
            <AuthImage
              path={`/verification/${match.id}/found-photo`}
              alt="Found person"
              className="h-44 w-full rounded-lg object-cover"
            />
            <p className="mt-1 text-sm text-slate-600">{match.found_location}{match.found_date ? `, ${match.found_date}` : ''}</p>
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}

        <div className="mt-6 grid sm:grid-cols-2 gap-3">
          <button
            onClick={() => setDecision('approve')}
            className={`flex items-center justify-center gap-2 rounded-lg border-2 py-3 text-sm font-semibold transition-colors ${
              decision === 'approve' ? 'border-green-600 bg-green-50 text-green-700' : 'border-slate-200 text-slate-600 hover:border-green-300'
            }`}
          >
            <ThumbsUp size={16} /> Approve Match
          </button>
          <button
            onClick={() => setDecision('reject')}
            className={`flex items-center justify-center gap-2 rounded-lg border-2 py-3 text-sm font-semibold transition-colors ${
              decision === 'reject' ? 'border-red-600 bg-red-50 text-red-700' : 'border-slate-200 text-slate-600 hover:border-red-300'
            }`}
          >
            <ThumbsDown size={16} /> Reject Match
          </button>
        </div>

        {decision === 'reject' && (
          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-sm font-medium text-navy mb-1">Reason for rejection *</label>
              <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                <option value="">Select a reason…</option>
                {rejectionReasons.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-navy mb-1">Comments</label>
              <textarea rows={2} value={comments} onChange={(e) => setComments(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50">Close</button>
          <button
            disabled={!decision || (decision === 'reject' && !reason) || submitting}
            onClick={() => setConfirmOpen(true)}
            className="px-4 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium"
          >
            {submitting ? 'Submitting…' : 'Submit Decision'}
          </button>
        </div>
      </div>

      <ConfirmationModal
        open={confirmOpen}
        title={decision === 'approve' ? 'Approve this match?' : 'Reject this match?'}
        message={
          decision === 'approve'
            ? 'The volunteer will be notified and permitted contact information will be released according to access policy.'
            : 'The candidate will be recorded as a rejected match and added to false-match history with your feedback.'
        }
        confirmLabel={decision === 'approve' ? 'Approve' : 'Reject'}
        danger={decision === 'reject'}
        onConfirm={submit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}

export function MatchVerificationPage() {
  const { matches, loading } = useMatches()
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-100"><h3 className="font-semibold text-navy">All Match Records</h3></div>
      {loading ? <LoadingSpinner /> : <DataTable columns={matchColumns()} data={matches} />}
    </div>
  )
}

export function FamilyNotificationsPage() {
  const [items, setItems] = useState<ApiNotification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<ApiNotification[]>('/notifications')
      .then((r) => setItems(r.data))
      .finally(() => setLoading(false))
  }, [])

  const markRead = async (id: number) => {
    await api.post(`/notifications/${id}/read`)
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  return loading ? <LoadingSpinner /> : (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100">
      {items.map((n) => (
        <button key={n.id} onClick={() => !n.read && markRead(n.id)} className="w-full text-left px-5 py-4 flex gap-4 hover:bg-slate-50">
          <div className={`p-2 rounded-lg h-fit ${n.read ? 'bg-slate-100 text-slate-500' : 'bg-blue-50 text-blue-600'}`}>
            <Bell size={18} />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <p className="font-medium text-navy text-sm">{n.title}</p>
              <span className="text-xs text-slate-400">{n.created_at.slice(0, 16).replace('T', ' ')}</span>
            </div>
            <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
          </div>
          {!n.read && <span className="h-2 w-2 rounded-full bg-blue-600 mt-2" />}
        </button>
      ))}
      {items.length === 0 && <EmptyState icon={Bell} title="No notifications" />}
    </div>
  )
}

export function VerificationHistoryPage() {
  const { matches, loading } = useMatches()
  const decided = matches.filter((m) => DECIDED.includes(m.status))
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <DashboardCard title="Approved" value={decided.filter((m) => m.status === 'Approved').length} icon={CheckCircle2} tone="green" />
        <DashboardCard title="Rejected" value={decided.filter((m) => m.status === 'Rejected').length} icon={XCircle} tone="red" />
        <DashboardCard title="Total Decisions" value={decided.length} icon={History} tone="primary" />
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-5 border-b border-slate-100"><h3 className="font-semibold text-navy">Past Decisions</h3></div>
        {loading ? <LoadingSpinner /> : <DataTable columns={matchColumns()} data={decided} />}
      </div>
    </div>
  )
}

export function FamilyAccountSettingsPage() {
  return <AccountSettings role="family" />
}

export function FamilyVerificationRedirect() {
  return <PotentialMatchesPage />
}
