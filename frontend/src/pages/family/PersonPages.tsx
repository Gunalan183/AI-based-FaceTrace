import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { User, Users, MapPin, Calendar, Ruler, FileText, Phone, Mail, Save, Trash2, ArrowLeft, ArrowRight, Loader2, Plus, Eye, UserCheck, Camera, ChevronLeft, ChevronRight, Check, BadgeCheck, AlertCircle, ShieldCheck } from 'lucide-react'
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

const inputCls = 'w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all'

function ProfileField({ icon: Icon, label, className, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { icon: React.ComponentType<{ size?: number; className?: string }>; label: string }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">{label}</label>
      <div className="relative">
        <Icon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input {...props} className={`${inputCls} pl-10 ${className ?? ''}`} />
      </div>
    </div>
  )
}

export function FamilyProfilePage() {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState({ name: '', phone: '', address: '' })
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/family/profile').then((r) => {
      setProfile(r.data)
      setForm({ name: r.data.name ?? '', phone: r.data.phone ?? '', address: r.data.address ?? '' })
    }).catch(() => setMsg({ type: 'error', text: 'Failed to load profile' }))
  }, [])

  const save = async () => {
    setBusy(true); setMsg(null)
    try {
      await api.put('/family/profile', { name: form.name, phone: form.phone, address: form.address })
      setMsg({ type: 'success', text: 'Profile updated successfully' })
    } catch (e) {
      setMsg({ type: 'error', text: errMsg(e, 'Update failed') })
    } finally {
      setBusy(false)
    }
  }

  const initials = (form.name || 'F').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up">
        {/* header band */}
        <div className="relative bg-navy px-6 py-6 text-white overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-600/25 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-lg font-bold shadow-lg shadow-blue-600/40 shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-lg leading-tight truncate">{form.name || 'Your Profile'}</h3>
              <p className="text-blue-300 text-sm truncate flex items-center gap-1.5 mt-0.5">
                <Mail size={13} /> {String(profile?.email ?? '')}
              </p>
            </div>
            <span className="ml-auto hidden sm:inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-blue-200 text-xs font-semibold px-3 py-1.5 rounded-full shrink-0">
              <BadgeCheck size={13} /> Family Account
            </span>
          </div>
        </div>

        {/* form */}
        <div className="p-6 sm:p-8">
          {!profile ? (
            <LoadingSpinner />
          ) : (
            <>
              {msg && (
                <p className={`mb-5 text-sm rounded-xl p-3.5 flex items-center gap-2 border animate-fade-up ${
                  msg.type === 'success'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-red-700 bg-red-50 border-red-200'
                }`}>
                  {msg.type === 'success' ? <BadgeCheck size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
                  {msg.text}
                </p>
              )}
              <div className="grid sm:grid-cols-2 gap-5">
                <ProfileField icon={User} label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" />
                <ProfileField icon={Mail} label="Email" value={String(profile.email ?? '')} disabled className="bg-slate-50 text-slate-400" />
                <ProfileField icon={Phone} label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+94 ..." />
                <ProfileField icon={MapPin} label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Your address" />
              </div>
              <div className="mt-7 flex items-center justify-between gap-4">
                <p className="text-xs text-slate-400">Changes apply to your family account immediately.</p>
                <button
                  onClick={save}
                  disabled={busy}
                  className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
                >
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} className="transition-transform group-hover:scale-110" />}
                  {busy ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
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
  const [dir, setDir] = useState(1)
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
    setDir(1); setStepError(null); setError(null); setStep(step + 1)
  }
  const back = () => { setDir(-1); setStepError(null); setStep(step - 1) }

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
    <div className="relative max-w-3xl mx-auto">
      {/* Animated background layer */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div
          className="absolute -top-28 -left-28 w-[420px] h-[420px] rounded-full bg-blue-400/20 blur-3xl animate-float-slow"
        />
        <div
          className="absolute top-1/4 -right-28 w-[380px] h-[380px] rounded-full bg-cyan-400/15 blur-3xl animate-float-slow"
          style={{ animationDelay: '-5s', animationDuration: '18s' }}
        />
        <div
          className="absolute -bottom-28 left-1/4 w-[340px] h-[340px] rounded-full bg-violet-400/15 blur-3xl animate-float-slow"
          style={{ animationDelay: '-9s', animationDuration: '16s' }}
        />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(37,99,235,0.08) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
      </div>

      <div className="relative bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/5 p-6 sm:p-8 animate-fade-up">
      {/* Header */}
      <div className="mb-8 flex items-start gap-4">
        <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
          <UserCheck size={22} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-navy font-display">Register Missing Person</h2>
          <p className="text-sm text-slate-500 mt-1">Complete the steps below. Fields marked * are required.</p>
        </div>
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
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-all duration-300 ${
                    done ? 'bg-blue-600 border-blue-600 text-white scale-100'
                    : active ? 'bg-white border-blue-600 text-blue-600 scale-110 shadow-md shadow-blue-600/20'
                    : 'bg-white border-slate-200 text-slate-400'
                  }`}>
                    {done ? <Check size={16} /> : <Icon size={16} />}
                  </div>
                  <span className={`mt-1.5 text-[11px] font-medium hidden sm:block transition-colors ${active ? 'text-blue-600' : done ? 'text-navy' : 'text-slate-400'}`}>
                    {s.title}
                  </span>
                </div>
                {i < wizardSteps.length - 1 && (
                  <div className="flex-1 h-0.5 mx-2 sm:mx-3 -mt-4 sm:-mt-5 rounded-full bg-slate-200 overflow-hidden">
                    <div className={`h-full rounded-full bg-blue-600 transition-all duration-500 ${i < step ? 'w-full' : 'w-0'}`} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
        {/* progress bar */}
        <div className="mt-4 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full animate-progress transition-all duration-500 ease-out"
            style={{ width: `${((step + 1) / wizardSteps.length) * 100}%` }}
          />
        </div>
        {/* Mobile step label */}
        <p className="sm:hidden mt-3 text-sm font-medium text-blue-600">Step {step + 1} of {wizardSteps.length} — {wizardSteps[step].title}</p>
      </div>

      {/* Errors */}
      {error && <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      {stepError && <p className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">{stepError}</p>}

      {/* Step content */}
      <div key={step} className={`min-h-[280px] ${dir === 1 ? 'animate-step-forward' : 'animate-step-back'}`}>
        {step === 0 && (
          <div>
            <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><StepIcon size={16} /></span> Photograph</h3>
            <p className="text-sm text-slate-500 mb-5">{wizardSteps[0].hint}. JPEG or PNG, max 5 MB. Optional — you can add it later.</p>
            <ImageUploader onFileSelect={setPhoto} />
            {photo && <p className="mt-3 text-xs text-emerald-600 font-medium">✓ {photo.name} selected</p>}
          </div>
        )}

        {step === 1 && (
          <div>
            <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><StepIcon size={16} /></span> Identity</h3>
            <p className="text-sm text-slate-500 mb-5">{wizardSteps[1].hint}.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-navy mb-1">Full Name *</label>
                <input required value={form.full_name} onChange={set('full_name')} className={inputCls} placeholder="e.g. Barani" />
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
            <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><StepIcon size={16} /></span> Last Seen</h3>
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
            <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><StepIcon size={16} /></span> Details & Contact</h3>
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
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-navy/10 hover:border-navy/30 text-navy text-sm font-semibold transition-colors">
              <ChevronLeft size={16} /> Back
            </button>
          )}
          <Link to="/family/missing-persons" className="inline-flex items-center px-4 py-2.5 rounded-xl border-2 border-navy/10 hover:border-navy/30 text-navy text-sm font-semibold transition-colors">Cancel</Link>
        </div>
        {step < wizardSteps.length - 1 ? (
          <button type="button" onClick={next}
            className="group inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5">
            Next <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </button>
        ) : (
          <button type="button" onClick={submit} disabled={busy}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {busy ? 'Registering…' : 'Register Missing Person'}
          </button>
        )}
      </div>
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
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 animate-fade-up">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users size={20} />
          </div>
          <div>
            <p className="text-sm text-slate-500">
              {cards.length} of {rows.length} record{rows.length === 1 ? '' : 's'}
              {query && ' match your search'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-64 sm:w-72"><SearchBar value={query} onChange={setQuery} placeholder="Search name, ID, location…" /></div>
          <Link
            to="/family/register-person"
            className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5 whitespace-nowrap"
          >
            <Plus size={16} className="transition-transform group-hover:rotate-90" /> Register Person
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Records', value: rows.length, icon: User, chip: 'bg-blue-50 text-blue-600' },
          { label: 'Active Cases', value: activeCount, icon: UserCheck, chip: 'bg-emerald-50 text-emerald-600' },
          { label: 'With Photo', value: withPhoto, icon: Camera, chip: 'bg-violet-50 text-violet-600' },
          { label: 'Showing', value: cards.length, icon: Eye, chip: 'bg-amber-50 text-amber-600' },
        ].map(({ label, value, icon: Icon, chip }) => (
          <div key={label} className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center gap-3.5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 animate-fade-up">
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

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2 animate-fade-up">
          <AlertCircle size={15} className="shrink-0" /> {error}
        </p>
      )}

      {/* Cards */}
      {loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200 overflow-hidden animate-pulse">
              <div className="h-44 bg-slate-200" />
              <div className="p-4 space-y-3">
                <div className="h-4 w-2/3 bg-slate-200 rounded" />
                <div className="h-3 w-1/2 bg-slate-100 rounded" />
                <div className="h-3 w-full bg-slate-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : cards.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-20 text-center animate-fade-up">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-slate-100 flex items-center justify-center">
            <User size={30} className="text-slate-400" />
          </div>
          <p className="mt-4 font-display font-semibold text-navy text-lg">{query ? 'No records match your search' : 'No missing persons registered'}</p>
          <p className="text-sm text-slate-500 mt-1.5 max-w-sm mx-auto">
            {query ? 'Try a different search term or clear the filter.' : 'Register a missing person to start AI-powered matching with volunteers.'}
          </p>
          {!query && (
            <Link to="/family/register-person" className="mt-6 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5">
              <Plus size={16} /> Register Missing Person
            </Link>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {cards.map((p) => {
            return (
              <div
                key={p.id}
                className="group bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-xl hover:shadow-slate-900/5 hover:-translate-y-1 transition-all duration-300 flex flex-col animate-fade-up"
              >
                {/* Photo */}
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                  {p.has_photo ? (
                    <AuthImage
                      path={`/family/missing-persons/${p.id}/photo`}
                      alt={p.fullName}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center">
                      <div className="h-20 w-20 rounded-full bg-slate-200 flex items-center justify-center text-slate-400">
                        <User size={36} />
                      </div>
                    </div>
                  )}
                  {/* bottom fade for chip legibility */}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />
                  <span className="absolute top-3 left-3 bg-white/90 backdrop-blur text-[11px] font-bold text-navy px-2.5 py-1 rounded-lg shadow-sm">
                    {p.personId}
                  </span>
                  <span className="absolute top-3 right-3"><StatusBadge status={p.status} /></span>
                  {p.daysMissing !== null && (
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 bg-black/55 backdrop-blur text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg">
                      <Calendar size={11} /> {p.daysMissing}d missing
                    </span>
                  )}
                </div>

                {/* Body */}
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-display font-semibold text-navy truncate">{p.fullName}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{p.age} yrs · {p.gender}</p>
                    </div>
                  </div>

                  <div className="mt-3.5 space-y-2 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <span className="h-6 w-6 rounded-lg bg-slate-100 flex items-center justify-center shrink-0"><MapPin size={12} className="text-slate-500" /></span>
                      <span className="truncate">{p.lastSeenLocation}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="h-6 w-6 rounded-lg bg-slate-100 flex items-center justify-center shrink-0"><Calendar size={12} className="text-slate-500" /></span>
                      Missing since {p.missingDate}
                    </p>
                  </div>

                  <p className="mt-3 text-xs text-slate-500 line-clamp-2 leading-relaxed">{p.description}</p>

                  {/* Actions */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      to={`/family/missing-persons/${p.id}`}
                      className="group/btn inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      View Details <ArrowRight size={14} className="transition-transform group-hover/btn:translate-x-0.5" />
                    </Link>
                    <button
                      onClick={() => setToDelete(p)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors"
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

  const daysMissing = (() => {
    const diff = Date.now() - new Date(person.missingDate).getTime()
    return Number.isNaN(diff) ? null : Math.max(0, Math.floor(diff / 86400000))
  })()

  const detailItems = [
    { icon: MapPin, label: 'Last Seen', value: person.lastSeenLocation },
    { icon: Calendar, label: 'Missing Date', value: person.missingDate },
    { icon: Ruler, label: 'Height', value: person.height ?? '—' },
    { icon: Phone, label: 'Contact', value: person.contactInfo },
    ...(person.identifyingMarks ? [{ icon: FileText, label: 'Identifying Marks', value: person.identifyingMarks }] : []),
  ]

  return (
    <div className="space-y-6">
      <Link
        to="/family/missing-persons"
        className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-navy bg-white border border-slate-200 hover:border-slate-300 px-4 py-2 rounded-xl transition-all w-fit shadow-sm"
      >
        <ArrowLeft size={15} className="transition-transform group-hover:-translate-x-0.5" /> Back to records
      </Link>

      <div className="grid lg:grid-cols-[0.85fr_1.5fr] gap-6 items-start">
        {/* ============ Photo card ============ */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up">
          <div className="relative h-72 lg:h-80 bg-slate-100">
            {person.has_photo ? (
              <AuthImage path={`/family/missing-persons/${person.id}/photo`} alt={person.fullName} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <div className="h-24 w-24 rounded-full bg-slate-200 flex items-center justify-center text-slate-400">
                  <User size={44} />
                </div>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent" />
            <span className="absolute top-3 left-3 bg-white/90 backdrop-blur text-xs font-bold text-navy px-3 py-1.5 rounded-lg shadow-sm">
              {person.personId}
            </span>
            <span className="absolute bottom-3 left-3">
              <StatusBadge status={person.status} className="bg-white/90 backdrop-blur" />
            </span>
          </div>
          <div className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Registered</p>
                <p className="text-sm font-medium text-navy mt-0.5">{person.registeredAt}</p>
              </div>
              {daysMissing !== null && (
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Missing for</p>
                  <p className="text-lg font-bold text-rose-600 font-display leading-tight">{daysMissing}d</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ============ Details column ============ */}
        <div className="space-y-6">
          {/* identity header */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 animate-fade-up" style={{ animationDelay: '60ms' }}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-navy font-display">{person.fullName}</h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100 px-3 py-1 rounded-full">
                    <User size={12} /> {person.age} yrs
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-100 px-3 py-1 rounded-full">
                    {person.gender}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 px-3 py-1 rounded-full">
                    ID {person.personId}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* case details */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 animate-fade-up" style={{ animationDelay: '120ms' }}>
            <h3 className="font-display font-semibold text-navy flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><FileText size={15} /></span>
              Case Details
            </h3>
            <div className="mt-5 grid sm:grid-cols-2 gap-4">
              {detailItems.map((d) => (
                <div key={d.label} className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-100">
                  <div className="h-9 w-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-blue-600 shrink-0 shadow-sm">
                    <d.icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">{d.label}</p>
                    <p className="text-sm font-medium text-navy mt-0.5 break-words">{d.value}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 p-4 rounded-xl bg-slate-50/70 border border-slate-100">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Description</p>
              <p className="text-sm text-slate-700 leading-relaxed">{person.description}</p>
            </div>
          </div>

          {/* info banner */}
          <div className="relative overflow-hidden rounded-2xl bg-navy text-white p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '180ms' }}>
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-600/25 blur-3xl" />
            <div className="relative flex gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <ShieldCheck size={19} className="text-blue-300" />
              </div>
              <div>
                <p className="text-sm font-semibold">Your data stays protected</p>
                <p className="text-blue-200/80 text-sm mt-1 leading-relaxed">
                  This photo is stored securely and served only to your account. Facial embeddings power AI matching — details are released to volunteers only after you approve a match.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
