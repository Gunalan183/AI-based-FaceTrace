import { useEffect, useState } from 'react'
import {
  Save, Trash2, User, Mail, Phone, MapPin, Building2,
  ShieldCheck, Loader2, AlertCircle, BadgeCheck, Settings2,
} from 'lucide-react'
import { api } from '../services/api'
import { errMsg } from '../utils/errors'
import { ConfirmationModal } from './ui/ConfirmationModal'
import { LoadingSpinner } from './ui/LoadingSpinner'

interface ProfileResponse {
  id: number
  name: string
  email: string
  phone: string | null
  address?: string | null
  organisation?: string | null
  status: string
  consent_at: string | null
  consent_version: string | null
  deletion_requested: boolean
}

const inputCls = 'w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all'

function Field({ icon: Icon, label, hint, ...props }: React.InputHTMLAttributes<HTMLInputElement> & {
  icon: React.ComponentType<{ size?: number; className?: string }>
  label: string
  hint?: string
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">{label}</label>
      <div className="relative">
        <Icon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input {...props} className={`${inputCls} ${props.disabled ? 'bg-slate-50 text-slate-400' : ''}`} />
      </div>
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  )
}

export function AccountSettings({ role }: { role: 'family' | 'volunteer' }) {
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [form, setForm] = useState({ name: '', phone: '', extra: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    api.get<ProfileResponse>(`/${role}/profile`)
      .then((r) => {
        setProfile(r.data)
        setForm({
          name: r.data.name,
          phone: r.data.phone ?? '',
          extra: role === 'family' ? (r.data.address ?? '') : (r.data.organisation ?? ''),
        })
      })
      .catch((e) => setError(errMsg(e, 'Failed to load profile')))
      .finally(() => setLoading(false))
  }, [role])

  const save = async () => {
    setSaving(true); setError(null); setMsg(null)
    try {
      const payload: Record<string, string> = { name: form.name, phone: form.phone }
      if (role === 'family') payload.address = form.extra
      else payload.organisation = form.extra
      await api.put(`/${role}/profile`, payload)
      setMsg({ type: 'success', text: 'Profile updated successfully' })
    } catch (e) {
      setMsg({ type: 'error', text: errMsg(e, 'Update failed') })
    } finally {
      setSaving(false)
    }
  }

  const requestDeletion = async () => {
    setDeleting(true)
    try {
      await api.post('/auth/request-deletion')
      setProfile((p) => (p ? { ...p, deletion_requested: true } : p))
      setConfirmDelete(false)
      setMsg({ type: 'success', text: 'Deletion request submitted — an administrator will review it.' })
    } catch (e) {
      setMsg({ type: 'error', text: errMsg(e, 'Request failed') })
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <LoadingSpinner />
  if (!profile) return <p className="text-sm text-red-600">{error ?? 'Profile unavailable'}</p>

  const initials = (form.name || profile.email || 'U').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const roleLabel = role === 'family' ? 'Family Account' : 'Volunteer Account'

  return (
    <div className="max-w-2xl space-y-6">
      {/* ============ Profile header ============ */}
      <div className="relative overflow-hidden rounded-2xl bg-navy text-white p-6 sm:p-7 animate-fade-up">
        <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-xl font-bold shadow-lg shadow-blue-600/40 shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display font-bold text-xl truncate">{form.name || profile.name}</h2>
            <p className="text-blue-300 text-sm truncate flex items-center gap-1.5 mt-0.5">
              <Mail size={13} /> {profile.email}
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-blue-200 text-xs font-semibold px-3 py-1.5 rounded-full shrink-0">
            <BadgeCheck size={13} /> {roleLabel}
          </span>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-slate-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
            <Settings2 size={11} /> Status: {profile.status}
          </span>
          {profile.consent_at && (
            <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <ShieldCheck size={11} /> Consent v{profile.consent_version ?? '—'} · {profile.consent_at.slice(0, 10)}
            </span>
          )}
        </div>
      </div>

      {/* ============ Messages ============ */}
      {msg && (
        <p className={`text-sm rounded-xl p-3.5 flex items-center gap-2 border animate-fade-up ${
          msg.type === 'success'
            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
            : 'text-red-700 bg-red-50 border-red-200'
        }`}>
          {msg.type === 'success' ? <BadgeCheck size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
          {msg.text}
        </p>
      )}
      {error && !msg && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2 animate-fade-up">
          <AlertCircle size={16} className="shrink-0" /> {error}
        </p>
      )}

      {/* ============ Profile form ============ */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 animate-fade-up" style={{ animationDelay: '60ms' }}>
        <h3 className="font-display font-semibold text-navy flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><User size={15} /></span>
          Profile Information
        </h3>
        <p className="text-xs text-slate-400 mt-2">
          {profile.consent_at
            ? `Consent recorded ${profile.consent_at.slice(0, 10)} (policy v${profile.consent_version ?? '—'}). Facial embeddings are treated as sensitive biometric data with restricted access.`
            : 'No consent record on file.'}
        </p>
        <div className="mt-5 grid sm:grid-cols-2 gap-5">
          <Field icon={User} label="Display Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
          <Field icon={Mail} label="Email" value={profile.email} disabled hint="Email cannot be changed" />
          <Field icon={Phone} label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+94 ..." />
          {role === 'family' ? (
            <Field icon={MapPin} label="Address" value={form.extra} onChange={(e) => setForm({ ...form, extra: e.target.value })} placeholder="Your address" />
          ) : (
            <Field icon={Building2} label="Organisation" value={form.extra} onChange={(e) => setForm({ ...form, extra: e.target.value })} placeholder="Organisation name" />
          )}
        </div>
        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-xs text-slate-400">Changes apply to your account immediately.</p>
          <button
            onClick={save}
            disabled={saving || !form.name.trim()}
            className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-6 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} className="transition-transform group-hover:scale-110" />}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* ============ Danger zone ============ */}
      <div className="relative overflow-hidden rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 to-white p-6 sm:p-7 animate-fade-up" style={{ animationDelay: '120ms' }}>
        <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-red-200/40 blur-3xl" />
        <div className="relative">
          <h3 className="font-display font-semibold text-red-700 flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-red-100 text-red-600"><Trash2 size={15} /></span>
            Danger Zone
          </h3>
          <p className="text-sm text-red-600/90 mt-2 leading-relaxed max-w-lg">
            Deleting your account removes your profile, photos and facial embeddings. Match and audit
            records are retained where required for verification history.
          </p>
          {profile.deletion_requested ? (
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              <AlertCircle size={15} /> Deletion request pending administrator review.
            </p>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 px-5 py-2.5 rounded-xl shadow-lg shadow-red-600/25 transition-all hover:-translate-y-0.5"
            >
              <Trash2 size={15} /> Request Account Deletion
            </button>
          )}
        </div>
      </div>

      <ConfirmationModal
        open={confirmDelete}
        title="Request account deletion?"
        message="This flags your account for deletion. An administrator will process the request and remove your personal data, photos and embeddings subject to the retention policy. This cannot be undone once processed."
        confirmLabel={deleting ? 'Submitting…' : 'Request Deletion'}
        danger
        onConfirm={requestDeletion}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  )
}
