import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { User, MapPin, Calendar, Ruler, FileText, Phone, Save, Trash2, ArrowLeft, Loader2 } from 'lucide-react'
import { api } from '../../services/api'
import { errMsg } from '../../utils/errors'
import { AuthImage } from '../../components/ui/AuthImage'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ImageUploader } from '../../components/ui/ImageUploader'
import { SearchBar } from '../../components/ui/SearchBar'
import { ConfirmationModal } from '../../components/ui/ConfirmationModal'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import type { MissingPerson } from '../../types'

interface ApiPerson {
  id: number
  person_id: string
  full_name: string
  age: number
  gender: string
  last_seen_location: string
  missing_date: string
  height: string | null
  identifying_marks: string | null
  description: string
  contact_info: string
  status: string
  has_photo: boolean
  created_at: string
}

function mapPerson(p: ApiPerson): MissingPerson {
  return {
    id: p.id,
    personId: p.person_id,
    fullName: p.full_name,
    age: p.age,
    gender: p.gender as MissingPerson['gender'],
    lastSeenLocation: p.last_seen_location,
    missingDate: p.missing_date,
    height: p.height ?? undefined,
    identifyingMarks: p.identifying_marks ?? undefined,
    description: p.description,
    contactInfo: p.contact_info,
    status: p.status as MissingPerson['status'],
    registeredAt: p.created_at.slice(0, 10),
    familyId: 0,
    has_photo: p.has_photo,
  }
}

const inputCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

export function FamilyProfilePage() {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState({ name: '', phone: '', address: '' })
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    api.get('/family/profile').then((r) => {
      setProfile(r.data)
      setForm({ name: r.data.name ?? '', phone: r.data.phone ?? '', address: r.data.address ?? '' })
    }).catch(() => setMsg('Failed to load profile'))
  }, [])

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-2xl">
      <h3 className="font-semibold text-navy mb-6">Profile Information</h3>
      {!profile ? (
        <LoadingSpinner />
      ) : (
        <>
          {msg && <p className="mb-4 text-sm text-red-600">{msg}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block text-xs text-slate-500 mb-1">Full Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></div>
            <div><label className="block text-xs text-slate-500 mb-1">Email</label>
              <input value={String(profile.email ?? '')} disabled className={`${inputCls} bg-slate-50`} /></div>
            <div><label className="block text-xs text-slate-500 mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></div>
            <div><label className="block text-xs text-slate-500 mb-1">Address</label>
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} /></div>
          </div>
          <button
            onClick={async () => {
              try {
                await api.put('/family/profile', { name: form.name, phone: form.phone, address: form.address })
                setMsg('Profile updated')
              } catch (e) { setMsg(errMsg(e, 'Update failed')) }
            }}
            className="mt-6 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg"
          >
            <Save size={15} /> Save Changes
          </button>
        </>
      )}
    </div>
  )
}

export function RegisterMissingPersonPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    full_name: '', age: '', gender: 'Female', last_seen_location: '', missing_date: '',
    height: '', identifying_marks: '', description: '', contact_info: '',
  })
  const [photo, setPhoto] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-3xl">
      <h3 className="font-semibold text-navy mb-1">Register Missing Person</h3>
      <p className="text-sm text-slate-500 mb-6">Fields marked * are required. A clear face photo is needed for AI matching (processed in a later phase).</p>
      {error && <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true); setError(null)
          try {
            const { data } = await api.post('/family/missing-persons', {
              full_name: form.full_name, age: Number(form.age), gender: form.gender,
              last_seen_location: form.last_seen_location, missing_date: form.missing_date,
              height: form.height || null, identifying_marks: form.identifying_marks || null,
              description: form.description, contact_info: form.contact_info,
            })
            if (photo) {
              const fd = new FormData()
              fd.append('photo', photo)
              await api.post(`/family/missing-persons/${data.id}/photo`, fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
              })
            }
            navigate('/family/missing-persons')
          } catch (err) {
            setError(errMsg(err, 'Registration failed'))
          } finally {
            setBusy(false)
          }
        }}
      >
        <div>
          <label className="block text-sm font-medium text-navy mb-1">Photograph</label>
          <ImageUploader onFileSelect={setPhoto} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Full Name *</label>
            <input required value={form.full_name} onChange={set('full_name')} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-navy mb-1">Age *</label>
              <input required type="number" min={1} max={120} value={form.age} onChange={set('age')} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-navy mb-1">Gender *</label>
              <select value={form.gender} onChange={set('gender')} className={inputCls}>
                <option>Female</option><option>Male</option><option>Other</option>
              </select>
            </div>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Last Seen Location *</label>
            <input required value={form.last_seen_location} onChange={set('last_seen_location')} className={inputCls} placeholder="e.g. Downtown transit station" />
          </div>
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Missing Date *</label>
            <input required type="date" value={form.missing_date} onChange={set('missing_date')} className={inputCls} />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Height (optional)</label>
            <input value={form.height} onChange={set('height')} className={inputCls} placeholder="e.g. 5 ft 6 in" />
          </div>
          <div>
            <label className="block text-sm font-medium text-navy mb-1">Identifying Marks (optional)</label>
            <input value={form.identifying_marks} onChange={set('identifying_marks')} className={inputCls} placeholder="Scars, tattoos, etc." />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-navy mb-1">Description *</label>
          <textarea required rows={3} value={form.description} onChange={set('description')} className={inputCls} placeholder="Clothing, belongings, circumstances…" />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy mb-1">Contact Information *</label>
          <input required value={form.contact_info} onChange={set('contact_info')} className={inputCls} placeholder="Phone or email for coordination" />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-lg">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {busy ? 'Registering…' : 'Register Missing Person'}
          </button>
          <Link to="/family/missing-persons" className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium">Cancel</Link>
        </div>
      </form>
    </div>
  )
}

export function MissingPersonRecordsPage() {
  const [rows, setRows] = useState<MissingPerson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [toDelete, setToDelete] = useState<MissingPerson | null>(null)

  const load = () => {
    setLoading(true)
    api.get<ApiPerson[]>('/family/missing-persons')
      .then((r) => setRows(r.data.map(mapPerson)))
      .catch((e) => setError(errMsg(e, 'Failed to load records')))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const filtered = rows.filter((p) =>
    [p.fullName, p.personId, p.lastSeenLocation].join(' ').toLowerCase().includes(query.toLowerCase()),
  )

  const columns: Column<MissingPerson>[] = [
    { key: 'personId', header: 'ID' },
    { key: 'fullName', header: 'Name' },
    { key: 'age', header: 'Age' },
    { key: 'lastSeenLocation', header: 'Last Seen' },
    { key: 'missingDate', header: 'Missing Since' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions', header: '', render: (r) => (
        <div className="flex gap-2">
          <Link to={`/family/missing-persons/${r.id}`} className="text-xs text-blue-600 hover:underline">View</Link>
          <button onClick={() => setToDelete(r)} className="text-xs text-red-600 hover:underline inline-flex items-center gap-1">
            <Trash2 size={12} /> Delete
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between">
        <h3 className="font-semibold text-navy">Missing Person Records</h3>
        <div className="w-64"><SearchBar value={query} onChange={setQuery} placeholder="Search records…" /></div>
      </div>
      {error && <p className="px-5 py-3 text-sm text-red-600">{error}</p>}
      {loading ? <LoadingSpinner /> : (
        <DataTable columns={columns} data={filtered} emptyTitle="No missing persons registered" emptyDescription="Register a missing person to start matching." />
      )}
      <ConfirmationModal
        open={!!toDelete}
        title="Delete record?"
        message={`This will remove ${toDelete?.fullName}'s record and associated embeddings. This action cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={async () => {
          if (!toDelete) return
          try {
            await api.delete(`/family/missing-persons/${toDelete.id}`)
            setRows(rows.filter((r) => r.id !== toDelete.id))
          } catch (e) { setError(errMsg(e, 'Delete failed')) }
          setToDelete(null)
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

export function MissingPersonDetailsPage() {
  const { id } = useParams()
  const [person, setPerson] = useState<MissingPerson | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<ApiPerson>(`/family/missing-persons/${id}`)
      .then((r) => setPerson(mapPerson(r.data)))
      .catch((e) => setError(errMsg(e, 'Failed to load record')))
  }, [id])

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!person) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <Link to="/family/missing-persons" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy">
        <ArrowLeft size={15} /> Back to records
      </Link>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          {person.has_photo ? (
            <AuthImage path={`/family/missing-persons/${person.id}/photo`} alt={person.fullName} className="h-56 w-full rounded-xl object-cover" />
          ) : (
            <div className="h-56 rounded-xl bg-slate-200 flex items-center justify-center text-slate-400"><User size={56} /></div>
          )}
          <div className="mt-5 space-y-3">
            {[
              ['Person ID', person.personId], ['Name', person.fullName], ['Age', String(person.age)],
              ['Gender', person.gender], ['Missing Since', person.missingDate], ['Status', person.status],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm border-b border-slate-100 pb-2">
                <span className="text-slate-500">{k}</span>
                <span className="font-medium text-navy">{k === 'Status' ? <StatusBadge status={v} /> : v}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-semibold text-navy mb-4">Case Details</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="flex gap-2"><MapPin size={16} className="text-slate-400 mt-0.5" /><div><p className="text-slate-500 text-xs">Last Seen</p><p className="text-navy">{person.lastSeenLocation}</p></div></div>
              <div className="flex gap-2"><Calendar size={16} className="text-slate-400 mt-0.5" /><div><p className="text-slate-500 text-xs">Missing Date</p><p className="text-navy">{person.missingDate}</p></div></div>
              <div className="flex gap-2"><Ruler size={16} className="text-slate-400 mt-0.5" /><div><p className="text-slate-500 text-xs">Height</p><p className="text-navy">{person.height ?? '—'}</p></div></div>
              <div className="flex gap-2"><Phone size={16} className="text-slate-400 mt-0.5" /><div><p className="text-slate-500 text-xs">Contact</p><p className="text-navy">{person.contactInfo}</p></div></div>
            </div>
            {person.identifyingMarks && (
              <div className="mt-4 flex gap-2 text-sm"><FileText size={16} className="text-slate-400 mt-0.5" /><div><p className="text-slate-500 text-xs">Identifying Marks</p><p className="text-navy">{person.identifyingMarks}</p></div></div>
            )}
            <div className="mt-4">
              <p className="text-slate-500 text-xs mb-1">Description</p>
              <p className="text-sm text-navy">{person.description}</p>
            </div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
            Photo stored securely and served only to your account. Facial embedding generation runs once the AI pipeline is enabled.
          </div>
        </div>
      </div>
    </div>
  )
}
