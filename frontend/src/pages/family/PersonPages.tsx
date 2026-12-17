import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { User, MapPin, Calendar, Ruler, FileText, Phone, Save, Trash2, ArrowLeft, Loader2, Plus, Eye, UserCheck, Camera, ChevronLeft, ChevronRight, Check } from 'lucide-react'
import { api } from '../../services/api'
import { errMsg } from '../../utils/errors'
import { AuthImage } from '../../components/ui/AuthImage'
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

const wizardSteps = [
  { key: 'photo', title: 'Photograph', icon: Camera, hint: 'A clear face photo powers AI matching' },
  { key: 'identity', title: 'Identity', icon: User, hint: 'Name, age and gender of the missing person' },
  { key: 'lastseen', title: 'Last Seen', icon: MapPin, hint: 'Where and when they were last seen' },
  { key: 'details', title: 'Details & Contact', icon: FileText, hint: 'Description and coordination contact' },
]

export function RegisterMissingPersonPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    full_name: '', age: '', gender: 'Female', last_seen_location: '', missing_date: '',
    height: '', identifying_marks: '', description: '', contact_info: '',
  })
  const [photo, setPhoto] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stepError, setStepError] = useState<string | null>(null)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })

  const ageNum = Number(form.age)
  const stepValid = [
    true, // photo is optional
    form.full_name.trim().length >= 2 && Number.isInteger(ageNum) && ageNum >= 1 && ageNum <= 120,
    form.last_seen_location.trim().length >= 2 && form.missing_date !== '',
    form.description.trim().length >= 5 && form.contact_info.trim().length >= 3,
  ]
  const stepMessages = [
    null,
    'Enter the full name (min 2 characters) and a valid age (1–120).',
    'Last seen location and missing date are required.',
    'Description needs at least 5 characters and contact info at least 3.',
  ]

  const next = () => {
    if (!stepValid[step]) { setStepError(stepMessages[step]); return }
    setStepError(null); setError(null); setStep(step + 1)
  }
  const back = () => { setStepError(null); setStep(step - 1) }

  const submit = async () => {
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
      setBusy(false)
    }
  }

  const StepIcon = wizardSteps[step].icon

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-navy">Register Missing Person</h2>
        <p className="text-sm text-slate-500 mt-1">Complete the steps below. Fields marked * are required.</p>
      </div>

      {/* Step indicator */}
      <div className="mb-8">
        <div className="flex items-center">
          {wizardSteps.map((s, i) => {
            const done = i < step
            const active = i === step
            const Icon = s.icon
            return (
              <div key={s.key} className={`flex items-center ${i < wizardSteps.length - 1 ? 'flex-1' : ''}`}>
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors ${
                    done ? 'bg-blue-600 border-blue-600 text-white'
                    : active ? 'bg-white border-blue-600 text-blue-600'
                    : 'bg-white border-slate-300 text-slate-400'
                  }`}>
                    {done ? <Check size={16} /> : <Icon size={16} />}
                  </div>
                  <span className={`mt-1.5 text-[11px] font-medium hidden sm:block ${active ? 'text-blue-600' : done ? 'text-slate-600' : 'text-slate-400'}`}>
                    {s.title}
                  </span>
                </div>
                {i < wizardSteps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 sm:mx-3 rounded ${i < step ? 'bg-blue-600' : 'bg-slate-200'}`} />
                )}
              </div>
            )
          })}
        </div>
        {/* Mobile step label */}
        <p className="sm:hidden mt-3 text-sm font-medium text-blue-600">Step {step + 1} of {wizardSteps.length} — {wizardSteps[step].title}</p>
      </div>

      {/* Errors */}
      {error && <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      {stepError && <p className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">{stepError}</p>}

      {/* Step content */}
      <div className="min-h-[280px]">
        {step === 0 && (
          <div>
            <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><StepIcon size={18} className="text-blue-600" /> Photograph</h3>
            <p className="text-sm text-slate-500 mb-5">{wizardSteps[0].hint}. JPEG or PNG, max 5 MB. Optional — you can add it later.</p>
            <ImageUploader onFileSelect={setPhoto} />
            {photo && <p className="mt-3 text-xs text-emerald-600 font-medium">✓ {photo.name} selected</p>}
          </div>
        )}

        {step === 1 && (
          <div>
            <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><StepIcon size={18} className="text-blue-600" /> Identity</h3>
            <p className="text-sm text-slate-500 mb-5">{wizardSteps[1].hint}.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-navy mb-1">Full Name *</label>
                <input required value={form.full_name} onChange={set('full_name')} className={inputCls} placeholder="e.g. Gunalan" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-navy mb-1">Age *</label>
                  <input required type="number" min={1} max={120} value={form.age} onChange={set('age')} className={inputCls} placeholder="e.g. 22" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy mb-1">Gender *</label>
                  <select value={form.gender} onChange={set('gender')} className={inputCls}>
                    <option>Female</option><option>Male</option><option>Other</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><StepIcon size={18} className="text-blue-600" /> Last Seen</h3>
            <p className="text-sm text-slate-500 mb-5">{wizardSteps[2].hint}.</p>
            <div className="space-y-4">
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
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><StepIcon size={18} className="text-blue-600" /> Details & Contact</h3>
            <p className="text-sm text-slate-500 mb-5">{wizardSteps[3].hint}.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-navy mb-1">Description *</label>
                <textarea required rows={4} value={form.description} onChange={set('description')} className={inputCls} placeholder="Clothing, belongings, circumstances…" />
              </div>
              <div>
                <label className="block text-sm font-medium text-navy mb-1">Contact Information *</label>
                <input required value={form.contact_info} onChange={set('contact_info')} className={inputCls} placeholder="Phone or email for coordination" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
        <div className="flex gap-3">
          {step > 0 && (
            <button type="button" onClick={back} disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium">
              <ChevronLeft size={16} /> Back
            </button>
          )}
          <Link to="/family/missing-persons" className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium">Cancel</Link>
        </div>
        {step < wizardSteps.length - 1 ? (
          <button type="button" onClick={next}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-lg">
            Next <ChevronRight size={16} />
          </button>
        ) : (
          <button type="button" onClick={submit} disabled={busy}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-lg">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {busy ? 'Registering…' : 'Register Missing Person'}
          </button>
        )}
      </div>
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

  const cards = useMemo(() => {
    const q = query.toLowerCase()
    const now = Date.now()
    return rows
      .filter((p) =>
        [p.fullName, p.personId, p.lastSeenLocation, p.description].join(' ').toLowerCase().includes(q),
      )
      .map((p) => {
        const diff = now - new Date(p.missingDate).getTime()
        return { ...p, daysMissing: Number.isNaN(diff) ? null : Math.max(0, Math.floor(diff / 86400000)) }
      })
  }, [rows, query])

  const activeCount = rows.filter((p) => p.status === 'Active').length
  const withPhoto = rows.filter((p) => p.has_photo).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-navy">Missing Person Records</h2>
          <p className="text-sm text-slate-500 mt-1">Manage the people you're searching for and track their AI matching status.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-64"><SearchBar value={query} onChange={setQuery} placeholder="Search name, ID, location…" /></div>
          <Link
            to="/family/register-person"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm whitespace-nowrap"
          >
            <Plus size={16} /> Register Person
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Records', value: rows.length, icon: User, tone: 'text-blue-600 bg-blue-50' },
          { label: 'Active Cases', value: activeCount, icon: UserCheck, tone: 'text-emerald-600 bg-emerald-50' },
          { label: 'With Photo', value: withPhoto, icon: Camera, tone: 'text-violet-600 bg-violet-50' },
          { label: 'Showing', value: cards.length, icon: Eye, tone: 'text-amber-600 bg-amber-50' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${tone}`}><Icon size={18} /></div>
            <div>
              <p className="text-xl font-bold text-navy leading-none">{value}</p>
              <p className="text-xs text-slate-500 mt-1">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}

      {/* Cards */}
      {loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => <div key={i} className="h-64 rounded-xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : cards.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm py-16 text-center">
          <User size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="font-medium text-navy">{query ? 'No records match your search' : 'No missing persons registered'}</p>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            {query ? 'Try a different search term.' : 'Register a missing person to start AI-powered matching.'}
          </p>
          {!query && (
            <Link to="/family/register-person" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg">
              <Plus size={15} /> Register Missing Person
            </Link>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {cards.map((p) => {
            return (
              <div key={p.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow flex flex-col">
                {/* Photo */}
                <div className="relative h-44 bg-slate-100">
                  {p.has_photo ? (
                    <AuthImage path={`/family/missing-persons/${p.id}/photo`} alt={p.fullName} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-slate-300"><User size={48} /></div>
                  )}
                  <span className="absolute top-3 left-3 bg-white/90 backdrop-blur text-[11px] font-semibold text-navy px-2 py-1 rounded-md">
                    {p.personId}
                  </span>
                  <span className="absolute top-3 right-3"><StatusBadge status={p.status} /></span>
                </div>

                {/* Body */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-navy">{p.fullName}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{p.age} yrs · {p.gender}</p>
                    </div>
                    {p.daysMissing !== null && (
                      <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-md whitespace-nowrap">
                        {p.daysMissing}d missing
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5"><MapPin size={13} className="text-slate-400 shrink-0" />{p.lastSeenLocation}</p>
                    <p className="flex items-center gap-1.5"><Calendar size={13} className="text-slate-400 shrink-0" />Missing since {p.missingDate}</p>
                  </div>

                  <p className="mt-3 text-xs text-slate-500 line-clamp-2">{p.description}</p>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      to={`/family/missing-persons/${p.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      <Eye size={15} /> View Details
                    </Link>
                    <button
                      onClick={() => setToDelete(p)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-md"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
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
