import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2, XCircle, Eye, AlertTriangle,
  ThumbsUp, ThumbsDown, Bell, History, GitCompareArrows, X, ArrowRight,
  User, Phone, Mail, MapPin, Building2, Loader2, Gauge, ListChecks, ShieldCheck,
} from 'lucide-react'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ConfirmationModal } from '../../components/ui/ConfirmationModal'
import { SearchBar } from '../../components/ui/SearchBar'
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

function SimilarityBar({ value, threshold }: { value: number; threshold?: number }) {
  const pct = Math.round(value * 100)
  const color = pct >= 80 ? 'from-emerald-500 to-green-400' : pct >= 60 ? 'from-blue-500 to-cyan-400' : 'from-amber-500 to-orange-400'
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-2xl font-bold text-navy font-display">{pct}<span className="text-sm text-slate-400 font-medium">%</span></span>
        {threshold != null && <span className="text-[11px] text-slate-400">threshold {(threshold * 100).toFixed(0)}%</span>}
      </div>
      <div className="mt-1.5 h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-slate-400">cosine similarity</p>
    </div>
  )
}

function matchConfidence(match: ApiMatch) {
  const margin = match.similarity - match.threshold
  if (match.similarity >= 0.8 || margin >= 0.25) {
    return {
      label: 'Strong candidate',
      tone: 'emerald' as const,
      detail: 'Similarity is well above the decision threshold. Still verify visually — scores are not confirmed identities.',
    }
  }
  if (match.similarity >= 0.65 || margin >= 0.1) {
    return {
      label: 'Promising — verify carefully',
      tone: 'blue' as const,
      detail: 'Above threshold, but not decisive. Photo quality, angle, and age/progression can move the score.',
    }
  }
  return {
    label: 'Weak signal',
    tone: 'amber' as const,
    detail: 'Close to the threshold. Small quality differences can change this result — inspect both photos closely.',
  }
}

function qualityWarningInfo(warning: string) {
  const w = warning.toLowerCase()
  if (w.includes('blur')) {
    return { title: 'Blurred image', detail: 'Motion or focus blur can shift the embedding away from the true face.', reasons: ['Blurred Image'] }
  }
  if (w.includes('resolution') || w.includes('low res')) {
    return { title: 'Low resolution', detail: 'A small face area gives the model less detail to compare reliably.', reasons: ['Low Resolution'] }
  }
  if (w.includes('underexposed') || w.includes('lighting') || w.includes('dark') || w.includes('overexposed') || w.includes('bright')) {
    return { title: 'Lighting issue', detail: 'Strong shadows or blown-out highlights can distort facial features in the embedding.', reasons: ['Poor Lighting'] }
  }
  if (w.includes('multiple') || w.includes('face')) {
    return { title: 'Face detection concern', detail: 'Multiple or partial faces can produce an unreliable embedding for comparison.', reasons: ['Multiple Faces'] }
  }
  return { title: warning, detail: 'This quality signal may reduce matching reliability.', reasons: [] }
}

function suggestedRejectionReasons(match: ApiMatch, warnings: string[]) {
  const reasons = new Set<string>()
  const band = matchConfidence(match)
  for (const w of warnings) {
    for (const r of qualityWarningInfo(w).reasons) reasons.add(r)
  }
  if (band.tone !== 'emerald') {
    reasons.add('Different Facial Appearance')
    reasons.add('Face Angle Variation')
  }
  if (match.similarity < match.threshold + 0.08) reasons.add('Incorrect Candidate')
  return [...reasons].slice(0, 4)
}

const REVIEW_CHECKLIST = [
  'Compare facial structure — jawline, eyes, nose, and brow — not just overall resemblance.',
  'Check apparent age, gender presentation, and any identifying marks or scars.',
  'Weigh clothing, accessories, and context only as supporting evidence, not proof.',
  'Confirm the found location and date are plausible for your missing person.',
  'Remember: the AI score narrows candidates; your decision is the final verification.',
]

function MatchExplanationPanel({ match, onPickReason }: { match: ApiMatch; onPickReason?: (reason: string) => void }) {
  const warnings = match.quality_warnings ?? []
  const band = matchConfidence(match)
  const margin = match.similarity - match.threshold
  const suggested = suggestedRejectionReasons(match, warnings)
  const tone = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
  }[band.tone]

  return (
    <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-md shadow-blue-600/20">
            <Gauge size={19} />
          </div>
          <div>
            <p className="text-sm font-bold text-navy">AI match explanation</p>
            <p className="text-[11px] text-slate-500">How the system scored this candidate and what to check</p>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border ${tone}`}>
          {band.label}
        </span>
      </div>

      <p className="mt-3 text-[13px] leading-relaxed text-slate-600">{band.detail}</p>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'Similarity', value: `${(match.similarity * 100).toFixed(1)}%`, accent: 'text-navy' },
          { label: 'Threshold', value: `${(match.threshold * 100).toFixed(0)}%`, accent: 'text-slate-600' },
          { label: 'Margin', value: `${margin >= 0 ? '+' : ''}${(margin * 100).toFixed(1)} pts`, accent: margin >= 0 ? 'text-emerald-600' : 'text-rose-600' },
          { label: 'Euclidean', value: match.euclidean_distance != null ? match.euclidean_distance.toFixed(3) : '—', accent: 'text-slate-600' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-white border border-slate-200 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{s.label}</p>
            <p className={`mt-0.5 text-sm font-bold font-display ${s.accent}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span>Model <span className="font-semibold text-slate-700">{match.model_version}</span></span>
        <span>Detected <span className="font-semibold text-slate-700">{match.created_at.slice(0, 10)}</span></span>
        {match.report_ref && <span>Report <span className="font-semibold text-slate-700">{match.report_ref}</span></span>}
        {match.found_location && <span className="inline-flex items-center gap-1"><MapPin size={11} /> {match.found_location}</span>}
      </div>

      {warnings.length > 0 ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
          <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
            <AlertTriangle size={13} /> Face-quality signals ({warnings.length})
          </p>
          <ul className="mt-2 space-y-2">
            {warnings.map((w) => {
              const info = qualityWarningInfo(w)
              return (
                <li key={w} className="text-[12px] leading-relaxed text-amber-800">
                  <span className="font-semibold">{info.title}.</span>{' '}
                  <span className="text-amber-700/90">{info.detail}</span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12px] font-medium text-emerald-700 flex items-center gap-1.5">
          <CheckCircle2 size={13} /> No image-quality warnings on either photo.
        </div>
      )}

      {suggested.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">If you reject, consider</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggested.map((r) =>
              onPickReason ? (
                <button
                  key={r}
                  type="button"
                  onClick={() => onPickReason(r)}
                  className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 hover:border-rose-300 rounded-full px-3 py-1.5 transition-colors"
                  title="Select Reject and fill this reason"
                >
                  {r}
                </button>
              ) : (
                <span key={r} className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-full px-3 py-1.5">
                  {r}
                </span>
              ),
            )}
          </div>
        </div>
      )}

      <details className="mt-4 group">
        <summary className="cursor-pointer list-none flex items-center gap-1.5 text-[12px] font-bold text-slate-600 hover:text-navy transition-colors">
          <ListChecks size={14} className="text-blue-600" /> Human review checklist
        </summary>
        <ul className="mt-2.5 space-y-1.5 pl-5 list-disc text-[12px] leading-relaxed text-slate-600 marker:text-blue-400">
          {REVIEW_CHECKLIST.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </details>

      <p className="mt-4 pt-3 border-t border-slate-200 text-[11px] text-slate-400 flex items-start gap-1.5">
        <ShieldCheck size={13} className="mt-0.5 shrink-0 text-slate-400" />
        Cosine similarity ranks candidates only. Approval releases contact details and should follow visual confirmation.
      </p>
    </div>
  )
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
      {/* Disclaimer */}
      <div className="relative overflow-hidden rounded-2xl bg-amber-50 border border-amber-200/70 p-4 sm:p-5 animate-fade-up">
        <div className="flex gap-3">
          <div className="h-9 w-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle size={18} />
          </div>
          <div>
            <p className="text-sm font-semibold text-amber-800">AI-assisted, human-decided</p>
            <p className="text-sm text-amber-700/90 mt-0.5 leading-relaxed">
              Similarity scores indicate potential matches only — they are not confirmed identities. Review photographs carefully before deciding.
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 animate-fade-up" style={{ animationDelay: '60ms' }}>
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <GitCompareArrows size={20} />
          </div>
          <div>
            <p className="text-sm font-semibold text-navy">{pending.length} match{pending.length === 1 ? '' : 'es'} awaiting your review</p>
            <p className="text-xs text-slate-500">Highest similarity first — review each candidate carefully</p>
          </div>
        </div>
        <div className="w-64 sm:w-72"><SearchBar value={query} onChange={setQuery} placeholder="Search matches…" /></div>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2 animate-fade-up">
          <AlertTriangle size={15} className="shrink-0" /> {error}
        </p>
      )}

      {/* Match cards */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-5">
          {[0, 1].map((i) => <div key={i} className="h-52 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-20 text-center animate-fade-up">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-emerald-50 flex items-center justify-center">
            <CheckCircle2 size={30} className="text-emerald-500" />
          </div>
          <p className="mt-4 font-display font-semibold text-navy text-lg">All caught up</p>
          <p className="text-sm text-slate-500 mt-1.5 max-w-sm mx-auto">
            {query ? 'No pending matches match your search.' : 'No potential matches are waiting for review right now.'}
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {[...filtered]
            .sort((a, b) => b.similarity - a.similarity)
            .map((m) => (
              <div
                key={m.id}
                className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-xl hover:shadow-slate-900/5 hover:-translate-y-1 hover:border-blue-200 transition-all duration-300 animate-fade-up"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-400 tracking-wide">{m.match_id}</span>
                      <StatusBadge status={m.status} />
                    </div>
                    <h4 className="mt-1.5 font-display font-semibold text-navy truncate">
                      {m.missing_person_name ?? 'Restricted record'}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      Report {m.report_ref ?? m.found_report_id}
                      {m.found_location ? ` · ${m.found_location}` : ''}
                      {' · '}{m.created_at.slice(0, 10)}
                    </p>
                  </div>
                  <SimilarityBar value={m.similarity} threshold={m.threshold} />
                </div>

                {m.quality_warnings.length > 0 && (
                  <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1.5 w-fit">
                    <AlertTriangle size={12} /> {m.quality_warnings.length} quality warning{m.quality_warnings.length > 1 ? 's' : ''}
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Model {m.model_version}</span>
                  <button
                    onClick={() => setSelected(m)}
                    className="group/btn inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-navy hover:bg-slate-800 px-4 py-2 rounded-xl transition-colors"
                  >
                    <Eye size={15} /> Review Match
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 backdrop-blur-sm p-4 overflow-y-auto animate-fade-up">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-8 overflow-hidden">
        {/* header */}
        <div className="relative bg-navy px-6 py-5 text-white">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-600/25 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <GitCompareArrows size={16} className="text-blue-300" />
                <span className="text-[11px] font-bold uppercase tracking-widest text-blue-300">Match Review</span>
              </div>
              <h3 className="mt-1 text-xl font-bold font-display">{match.match_id}</h3>
              <p className="text-blue-200/80 text-xs mt-0.5">
                {match.missing_person_name ?? 'Restricted record'} · Detected {match.created_at.slice(0, 10)}
              </p>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors" aria-label="Close">
              <X size={18} />
            </button>
          </div>
          {/* similarity bar */}
          <div className="relative mt-4">
            <div className="flex justify-between text-[11px] text-slate-300 mb-1">
              <span>Cosine similarity</span>
              <span className="font-bold text-white">{(match.similarity * 100).toFixed(1)}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-700"
                style={{ width: `${Math.min(100, match.similarity * 100)}%` }}
              />
            </div>
            <p className="mt-1 text-[10px] text-slate-400">
              Threshold {(match.threshold * 100).toFixed(0)}%
              {match.euclidean_distance != null && ` · Euclidean distance ${match.euclidean_distance.toFixed(3)}`}
            </p>
          </div>
        </div>

        <div className="p-6">
          {match.quality_warnings.length > 0 && (
            <div className="mb-5 bg-amber-50 border border-amber-200/70 rounded-xl p-4">
              <p className="text-sm font-semibold text-amber-800 flex items-center gap-1.5">
                <AlertTriangle size={15} /> Image quality warnings
              </p>
              <ul className="list-disc ml-5 mt-1.5 text-sm text-amber-700 space-y-0.5">
                {match.quality_warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            </div>
          )}

          {/* photo comparison */}
          <div className="grid grid-cols-2 gap-4">
            <figure>
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <AuthImage
                  path={`/family/missing-persons/${match.missing_person_id}/photo`}
                  alt="Missing person"
                  className="h-52 w-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 bg-navy/80 backdrop-blur text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
                  Registered
                </span>
              </div>
              <figcaption className="mt-2 text-center">
                <p className="text-sm font-semibold text-navy">{match.missing_person_name ?? 'Missing person'}</p>
                <p className="text-[11px] text-slate-400">Reference photo</p>
              </figcaption>
            </figure>
            <figure>
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <AuthImage
                  path={`/verification/${match.id}/found-photo`}
                  alt="Found person"
                  className="h-52 w-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 bg-blue-600/90 backdrop-blur text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
                  Found
                </span>
              </div>
              <figcaption className="mt-2 text-center">
                <p className="text-sm font-semibold text-navy">Found person</p>
                <p className="text-[11px] text-slate-400 truncate">
                  Report {match.report_ref ?? match.found_report_id}
                  {match.found_location ? ` · ${match.found_location}` : ''}
                  {match.found_date ? `, ${match.found_date}` : ''}
                </p>
              </figcaption>
            </figure>
          </div>

          <MatchExplanationPanel
            match={match}
            onPickReason={(r) => { setDecision('reject'); setReason(r) }}
          />

          {error && <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 animate-fade-up">{error}</p>}

          {/* decision buttons */}
          <div className="mt-6 grid sm:grid-cols-2 gap-3">
            <button
              onClick={() => setDecision('approve')}
              className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3.5 text-sm font-semibold transition-all ${
                decision === 'approve'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-md shadow-emerald-600/10 scale-[1.02]'
                  : 'border-slate-200 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/50'
              }`}
            >
              <ThumbsUp size={17} /> Approve Match
            </button>
            <button
              onClick={() => setDecision('reject')}
              className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3.5 text-sm font-semibold transition-all ${
                decision === 'reject'
                  ? 'border-rose-500 bg-rose-50 text-rose-700 shadow-md shadow-rose-600/10 scale-[1.02]'
                  : 'border-slate-200 text-slate-600 hover:border-rose-300 hover:bg-rose-50/50'
              }`}
            >
              <ThumbsDown size={17} /> Reject Match
            </button>
          </div>

          {decision === 'reject' && (
            <div className="mt-4 space-y-3 animate-fade-up">
              <div>
                <label className="block text-sm font-medium text-navy mb-1.5">Reason for rejection *</label>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500">
                  <option value="">Select a reason…</option>
                  {rejectionReasons.map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-navy mb-1.5">Comments</label>
                <textarea rows={2} value={comments} onChange={(e) => setComments(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" placeholder="Optional details…" />
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button onClick={onClose} className="px-4 py-2.5 text-sm rounded-xl border-2 border-navy/10 hover:border-navy/25 text-navy font-semibold transition-colors">Close</button>
            <button
              disabled={!decision || (decision === 'reject' && !reason) || submitting}
              onClick={() => setConfirmOpen(true)}
              className={`px-5 py-2.5 text-sm rounded-xl text-white font-semibold transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0 ${
                decision === 'reject' ? 'bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-600/25' : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/25'
              }`}
            >
              {submitting ? 'Submitting…' : decision === 'reject' ? 'Submit Rejection' : 'Submit Approval'}
            </button>
          </div>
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

const VERIFY_FILTERS = [
  { key: 'all', label: 'All Records' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
] as const

interface VolunteerInfo {
  match_id: string
  report_id: string
  volunteer_name: string
  volunteer_phone: string | null
  volunteer_email: string | null
  organisation: string | null
  found_location: string
  found_date: string
  approved_at: string | null
}

function VolunteerInfoModal({ match, onClose }: { match: ApiMatch; onClose: () => void }) {
  const [info, setInfo] = useState<VolunteerInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<VolunteerInfo>(`/verification/${match.id}/volunteer-info`)
      .then((r) => setInfo(r.data))
      .catch((err) => setError(errMsg(err, 'Unable to load volunteer details')))
      .finally(() => setLoading(false))
  }, [match.id])

  const rows: [React.ReactNode, string | null | undefined][] = info ? [
    [<User key="i" size={14} />, info.volunteer_name],
    [<Phone key="p" size={14} />, info.volunteer_phone],
    [<Mail key="m" size={14} />, info.volunteer_email],
    [<Building2 key="b" size={14} />, info.organisation],
  ] : []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-up" onClick={(e) => e.stopPropagation()}>
        <div className="bg-navy text-white px-6 py-5 flex items-start justify-between">
          <div>
            <h3 className="font-display font-bold text-lg">Volunteer Details</h3>
            <p className="text-blue-300 text-xs mt-1">{match.match_id} · {match.report_ref ?? `Report #${match.found_report_id}`}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {loading ? (
          <div className="p-8 flex justify-center"><Loader2 size={24} className="animate-spin text-blue-600" /></div>
        ) : error ? (
          <p className="m-6 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" /> {error}
          </p>
        ) : info ? (
          <div className="px-6 py-5 space-y-4">
            <div className="pb-4 border-b border-slate-100">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Reporting Volunteer</p>
              <div className="space-y-2.5">
                {rows.filter(([, v]) => v).map(([icon, v], i) => (
                  <p key={i} className="flex items-center gap-2.5 text-sm text-navy">
                    <span className="text-slate-400">{icon}</span>
                    <span className="font-medium">{v}</span>
                  </p>
                ))}
              </div>
            </div>
            <div className="space-y-2.5 text-sm">
              <p className="flex items-center gap-2.5 text-navy">
                <MapPin size={14} className="text-slate-400 shrink-0" />
                <span className="font-medium">{info.found_location}</span>
              </p>
              <p className="text-xs text-slate-400 pl-6">Found on {info.found_date}</p>
            </div>
            <p className="text-[11px] text-slate-400 pt-3 border-t border-slate-100 flex items-center gap-1.5">
              <CheckCircle2 size={12} className="text-emerald-500" /> Released after your approval · access is audit-logged
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function MatchVerificationPage() {
  const { matches, loading, error } = useMatches()
  const [filter, setFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [volunteerFor, setVolunteerFor] = useState<ApiMatch | null>(null)

  const inBucket = (m: ApiMatch) =>
    filter === 'all' ? true
    : filter === 'pending' ? PENDING.includes(m.status)
    : m.status.toLowerCase() === filter

  const counts = {
    all: matches.length,
    pending: matches.filter((m) => PENDING.includes(m.status)).length,
    approved: matches.filter((m) => m.status === 'Approved').length,
    rejected: matches.filter((m) => m.status === 'Rejected').length,
  }

  const rows = matches
    .filter(inBucket)
    .filter((m) =>
      [m.match_id, m.missing_person_name ?? '', m.report_ref ?? '', m.status].join(' ').toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up">
        {[
          { label: 'Total Records', value: counts.all, icon: History, chip: 'bg-blue-50 text-blue-600' },
          { label: 'Awaiting Review', value: counts.pending, icon: Eye, chip: 'bg-amber-50 text-amber-600' },
          { label: 'Approved', value: counts.approved, icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600' },
          { label: 'Rejected', value: counts.rejected, icon: XCircle, chip: 'bg-rose-50 text-rose-600' },
        ].map(({ label, value, icon: Icon, chip }) => (
          <div key={label} className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center gap-3.5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${chip}`}>
              <Icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-navy font-display leading-none">{value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter + search */}
      <div className="flex flex-wrap items-center justify-between gap-4 animate-fade-up" style={{ animationDelay: '60ms' }}>
        <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
          {VERIFY_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                filter === f.key ? 'bg-navy text-white shadow-sm' : 'text-slate-500 hover:text-navy hover:bg-slate-50'
              }`}
            >
              {f.label}
              <span className={`ml-1.5 text-[11px] font-bold ${filter === f.key ? 'text-blue-300' : 'text-slate-400'}`}>{counts[f.key as keyof typeof counts]}</span>
            </button>
          ))}
        </div>
        <div className="w-64 sm:w-72"><SearchBar value={query} onChange={setQuery} placeholder="Search records…" /></div>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2 animate-fade-up">
          <AlertTriangle size={15} className="shrink-0" /> {error}
        </p>
      )}

      {/* Records */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '120ms' }}>
        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />)}
          </div>
        ) : rows.length === 0 ? (
          <div className="py-20 text-center">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-slate-100 flex items-center justify-center">
              <History size={30} className="text-slate-400" />
            </div>
            <p className="mt-4 font-display font-semibold text-navy">No records found</p>
            <p className="text-sm text-slate-500 mt-1">Try a different filter or search term.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((m) => {
              const pct = Math.round(m.similarity * 100)
              return (
                <div key={m.id} className="px-5 sm:px-6 py-4 flex items-center gap-4 hover:bg-slate-50/70 transition-colors group">
                  {/* similarity */}
                  <div className="hidden sm:block w-20 shrink-0">
                    <p className="text-sm font-bold text-navy">{pct}%</p>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-blue-500' : 'bg-amber-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  {/* info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-400 tracking-wide">{m.match_id}</span>
                      <StatusBadge status={m.status} />
                    </div>
                    <p className="mt-1 text-sm font-medium text-navy truncate">
                      {m.missing_person_name ?? 'Restricted record'}
                      {m.report_ref && <span className="text-slate-400 font-normal"> · Report {m.report_ref}</span>}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {m.created_at.slice(0, 10)}
                      {m.found_location ? ` · ${m.found_location}` : ''}
                      <span className="sm:hidden"> · {pct}% similarity</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {m.status === 'Approved' && (
                      <button
                        onClick={() => setVolunteerFor(m)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-colors"
                      >
                        <User size={14} /> Volunteer
                      </button>
                    )}
                    <ArrowRight size={15} className="text-slate-300 group-hover:text-blue-600 transition-colors" />
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {!loading && rows.length > 0 && (
          <div className="px-6 py-3 bg-slate-50/60 border-t border-slate-100 text-xs text-slate-400">
            Showing {rows.length} of {matches.length} records
          </div>
        )}
      </div>

      {volunteerFor && <VolunteerInfoModal match={volunteerFor} onClose={() => setVolunteerFor(null)} />}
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
  if (days < 30) return `${days}d ago`
  return iso.slice(0, 10)
}

export function FamilyNotificationsPage() {
  const [items, setItems] = useState<ApiNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [markingAll, setMarkingAll] = useState(false)

  useEffect(() => {
    api.get<ApiNotification[]>('/notifications')
      .then((r) => setItems(r.data))
      .finally(() => setLoading(false))
  }, [])

  const unread = items.filter((n) => !n.read).length

  const markRead = async (id: number) => {
    await api.post(`/notifications/${id}/read`)
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const markAll = async () => {
    setMarkingAll(true)
    try {
      await api.post('/notifications/read-all')
      setItems((prev) => prev.map((n) => ({ ...n, read: true })))
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 animate-fade-up">
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Bell size={20} />
            {unread > 0 && (
              <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
                {unread}
              </span>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-navy">{unread > 0 ? `${unread} unread notification${unread > 1 ? 's' : ''}` : 'All caught up'}</p>
            <p className="text-xs text-slate-500">Match alerts, verification updates and account events</p>
          </div>
        </div>
        {unread > 0 && (
          <button
            onClick={markAll}
            disabled={markingAll}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-4 py-2 rounded-xl transition-colors disabled:opacity-50"
          >
            <CheckCircle2 size={15} /> {markingAll ? 'Marking…' : 'Mark all read'}
          </button>
        )}
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-2xl bg-slate-100 animate-pulse ml-14" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-20 text-center animate-fade-up">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-slate-100 flex items-center justify-center">
            <Bell size={28} className="text-slate-400" />
          </div>
          <p className="mt-4 font-display font-semibold text-navy text-lg">No notifications</p>
          <p className="text-sm text-slate-500 mt-1.5">We'll notify you when matches arrive or decisions are made.</p>
        </div>
      ) : (
        <div className="relative max-w-2xl mx-auto animate-fade-up" style={{ animationDelay: '60ms' }}>
          {/* rail */}
          <div className="absolute left-[22px] top-2 bottom-2 w-px bg-gradient-to-b from-blue-300 via-slate-200 to-transparent" />
          <div className="space-y-5">
            {items.map((n) => {
              const isMatch = /match|verif|approv|reject/i.test(n.type + ' ' + n.title)
              return (
                <div key={n.id} className="relative flex gap-5 group">
                  {/* node */}
                  <div className={`relative z-10 h-11 w-11 rounded-full flex items-center justify-center shrink-0 border-4 border-slate-100 shadow-sm transition-transform duration-300 group-hover:scale-110 ${
                    n.read
                      ? 'bg-slate-300 text-slate-600'
                      : isMatch ? 'bg-blue-600 text-white shadow-blue-600/30' : 'bg-emerald-500 text-white shadow-emerald-600/30'
                  }`}>
                    {isMatch ? <GitCompareArrows size={17} /> : <Bell size={17} />}
                    {!n.read && <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-amber-400 border-2 border-white" />}
                  </div>
                  {/* card */}
                  <button
                    onClick={() => !n.read && markRead(n.id)}
                    className={`flex-1 text-left rounded-2xl border p-4 sm:p-5 transition-all duration-300 ${
                      n.read
                        ? 'bg-white border-slate-300 hover:border-slate-400 hover:shadow-md'
                        : 'bg-white border-blue-300 shadow-md shadow-blue-600/10 hover:shadow-lg hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className={`text-sm ${n.read ? 'font-semibold text-slate-700' : 'font-bold text-navy'}`}>{n.title}</p>
                      <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full shrink-0">{timeAgo(n.created_at)}</span>
                    </div>
                    <p className="text-[13px] text-slate-600 mt-1.5 leading-relaxed">{n.message}</p>
                    {!n.read && (
                      <span className="inline-flex items-center gap-1 mt-3 text-[11px] font-bold text-blue-600 uppercase tracking-wide">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-600" /> Tap to mark read
                      </span>
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function VerificationHistoryPage() {
  const { matches, loading, error } = useMatches()
  const decided = matches.filter((m) => DECIDED.includes(m.status))
  const approved = decided.filter((m) => m.status === 'Approved')
  const rejected = decided.filter((m) => m.status === 'Rejected')
  const approvalRate = decided.length ? Math.round((approved.length / decided.length) * 100) : 0

  const stats = [
    { label: 'Approved', value: approved.length, icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600' },
    { label: 'Rejected', value: rejected.length, icon: XCircle, chip: 'bg-rose-50 text-rose-600' },
    { label: 'Total Decisions', value: decided.length, icon: History, chip: 'bg-blue-50 text-blue-600' },
    { label: 'Approval Rate', value: `${approvalRate}%`, icon: ThumbsUp, chip: 'bg-violet-50 text-violet-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up">
        {stats.map(({ label, value, icon: Icon, chip }) => (
          <div key={label} className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center gap-3.5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${chip}`}>
              <Icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-navy font-display leading-none">{value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* outcome proportion bar */}
      {decided.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 animate-fade-up" style={{ animationDelay: '60ms' }}>
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-emerald-600">Approved {approved.length}</span>
            <span className="text-slate-400">Decision breakdown</span>
            <span className="text-rose-600">Rejected {rejected.length}</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
            <div className="h-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-700" style={{ width: `${(approved.length / decided.length) * 100}%` }} />
            <div className="h-full bg-gradient-to-r from-rose-500 to-red-400 transition-all duration-700" style={{ width: `${(rejected.length / decided.length) * 100}%` }} />
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2 animate-fade-up">
          <AlertTriangle size={15} className="shrink-0" /> {error}
        </p>
      )}

      {/* Decision records */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '120ms' }}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-navy">Past Decisions</h3>
            <p className="text-xs text-slate-400 mt-0.5">Every approve/reject decision you've made on potential matches</p>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">{decided.length} records</span>
        </div>
        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />)}
          </div>
        ) : decided.length === 0 ? (
          <div className="py-20 text-center">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-slate-100 flex items-center justify-center">
              <History size={30} className="text-slate-400" />
            </div>
            <p className="mt-4 font-display font-semibold text-navy">No decisions yet</p>
            <p className="text-sm text-slate-500 mt-1.5">Approved and rejected matches will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {[...decided]
              .sort((a, b) => b.created_at.localeCompare(a.created_at))
              .map((m) => {
                const approvedMatch = m.status === 'Approved'
                return (
                  <div key={m.id} className="px-5 sm:px-6 py-4 flex items-center gap-4 hover:bg-slate-50/70 transition-colors group">
                    {/* decision icon */}
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                      approvedMatch ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                    }`}>
                      {approvedMatch ? <CheckCircle2 size={19} /> : <XCircle size={19} />}
                    </div>
                    {/* info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-400 tracking-wide">{m.match_id}</span>
                        <StatusBadge status={m.status} />
                      </div>
                      <p className="mt-1 text-sm font-medium text-navy truncate">
                        {m.missing_person_name ?? 'Restricted record'}
                        {m.report_ref && <span className="text-slate-400 font-normal"> · Report {m.report_ref}</span>}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Decided {m.created_at.slice(0, 10)} · {(m.similarity * 100).toFixed(0)}% similarity
                      </p>
                    </div>
                    <ArrowRight size={15} className="text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
                  </div>
                )
              })}
          </div>
        )}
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
