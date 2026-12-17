import { useEffect, useState } from 'react'
import { Save, Trash2 } from 'lucide-react'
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

const inputCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

export function AccountSettings({ role }: { role: 'family' | 'volunteer' }) {
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [form, setForm] = useState({ name: '', phone: '', extra: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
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
      setMsg('Profile updated')
    } catch (e) {
      setError(errMsg(e, 'Update failed'))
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
      setMsg('Deletion request submitted — an administrator will review it.')
    } catch (e) {
      setError(errMsg(e, 'Request failed'))
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <LoadingSpinner />
  if (!profile) return <p className="text-sm text-red-600">{error ?? 'Profile unavailable'}</p>

  return (
    <div className="max-w-2xl space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-semibold text-navy mb-1">Account Settings</h3>
        <p className="text-xs text-slate-500 mb-4">
          {profile.consent_at
            ? `Consent to data processing recorded ${profile.consent_at.slice(0, 10)} (policy v${profile.consent_version ?? '—'}). Facial embeddings are treated as sensitive biometric data with restricted access.`
            : 'No consent record on file.'}
        </p>
        {error && <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
        {msg && <p className="mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">{msg}</p>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Display name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Email</label>
            <input value={profile.email} disabled className={`${inputCls} bg-slate-50 text-slate-500`} />
          </div>
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-medium text-navy mb-1">
              {role === 'family' ? 'Address' : 'Organisation'}
            </label>
            <input value={form.extra} onChange={(e) => setForm({ ...form, extra: e.target.value })} className={inputCls} />
          </div>
          <button
            onClick={save}
            disabled={saving || !form.name.trim()}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg"
          >
            <Save size={15} /> {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="bg-red-50 border border-red-200 rounded-xl p-6">
        <h3 className="font-semibold text-red-700">Danger Zone</h3>
        <p className="text-sm text-red-600 mt-1">
          Deleting your account removes your profile, photos and facial embeddings. Match and audit
          records are retained where required for verification history.
        </p>
        {profile.deletion_requested ? (
          <p className="mt-4 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 inline-block">
            Deletion request pending administrator review.
          </p>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-red-700 border border-red-300 rounded-lg px-4 py-2 hover:bg-red-100"
          >
            <Trash2 size={15} /> Request Account Deletion
          </button>
        )}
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
