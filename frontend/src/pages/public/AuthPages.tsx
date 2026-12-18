import { useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ScanFace, Mail, Lock, User, Phone, ArrowLeft, ArrowRight, AlertCircle, CheckCircle2, ShieldCheck, Users, Loader2 } from 'lucide-react'
import { api } from '../../services/api'
import { useAuth, roleHome } from '../../contexts/AuthContext'
import { errMsg } from '../../utils/errors'

function AuthCard({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-navy flex items-center justify-center px-4 py-10">
      {/* ambient background */}
      <div className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-blue-600/25 blur-3xl" />
      <div className="absolute -bottom-52 -left-32 w-[460px] h-[460px] rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="absolute top-1/3 left-1/4 w-[300px] h-[300px] rounded-full bg-blue-500/10 blur-3xl" />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />
      {/* soft vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(15,23,42,0.55)_100%)]" />

      <div className="relative w-full max-w-lg">
        <Link to="/" className="flex items-center justify-center gap-2 font-display font-bold text-2xl text-white mb-8 drop-shadow-sm">
          <span className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-600/40">
            <ScanFace className="text-white" size={22} />
          </span>
          Face<span className="text-blue-400">Trace</span>
        </Link>
        <div className="bg-white rounded-2xl border border-white/10 shadow-2xl shadow-black/30 p-8 animate-fade-up">
          <h1 className="text-2xl font-bold text-navy font-display">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">
          © 2026 FaceTrace · AI-assisted, human-verified
        </p>
      </div>
    </div>
  )
}

const inputCls =
  'w-full pl-10 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'

function Field({ icon: Icon, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { icon: React.ComponentType<{ size?: number; className?: string }> }) {
  return (
    <div className="relative">
      <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input {...props} className={inputCls} />
    </div>
  )
}

const loginHighlights = [
  { icon: CheckCircle2, label: 'Human-verified matches' },
  { icon: ShieldCheck, label: 'Privacy-first by design' },
  { icon: Users, label: 'Family & volunteer roles' },
]

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [params] = useSearchParams()

  return (
    <div className="min-h-screen flex items-stretch">
      {/* ============ Brand panel ============ */}
      <aside className="hidden lg:flex relative w-[46%] max-w-xl flex-col justify-between overflow-hidden bg-navy text-white p-12 xl:p-16">
        <div className="absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 w-[380px] h-[380px] rounded-full bg-cyan-500/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />

        <Link to="/" className="relative flex items-center gap-2.5 font-display font-bold text-2xl">
          <span className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-600/40">
            <ScanFace className="text-white" size={22} />
          </span>
          Face<span className="text-blue-400">Trace</span>
        </Link>

        <div className="relative">
          <h2 className="text-3xl xl:text-4xl font-bold font-display leading-tight">
            Every face back to<br />
            <span className="text-blue-400">its family.</span>
          </h2>
          <p className="mt-4 text-slate-300 leading-relaxed max-w-md">
            Sign in to continue a search, review potential matches, or
            volunteer your time in the community.
          </p>
          <ul className="mt-8 space-y-3.5">
            {loginHighlights.map((h) => (
              <li key={h.label} className="flex items-center gap-3 text-sm text-slate-300">
                <span className="h-8 w-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center">
                  <h.icon size={16} className="text-blue-300" />
                </span>
                {h.label}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          © 2026 FaceTrace. For authorised use only.
        </p>
      </aside>

      {/* ============ Form panel ============ */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link to="/" className="lg:hidden flex items-center justify-center gap-2 font-display font-bold text-2xl text-navy mb-8">
            <ScanFace className="text-blue-600" size={30} /> FaceTrace
          </Link>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/5 p-8 sm:p-10">
            <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-600 text-xs font-semibold px-3 py-1.5 rounded-full border border-blue-100">
              <ShieldCheck size={13} /> Secure sign in
            </div>
            <h1 className="mt-4 text-3xl font-bold text-navy font-display">Welcome back</h1>
            <p className="mt-1.5 text-sm text-slate-500">Sign in to your FaceTrace account</p>

            {params.get('registered') === 'volunteer' && (
              <p className="mt-5 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl p-3.5 flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0" />
                Registration received — check your email for a verification code.
              </p>
            )}
            {error && (
              <p className="mt-5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" /> {error}
              </p>
            )}

            <form
              className="mt-7 space-y-4"
              onSubmit={async (e) => {
                e.preventDefault()
                setBusy(true); setError(null)
                try {
                  const u = await login(email, password)
                  navigate(roleHome[u.role])
                } catch (err) {
                  setError(errMsg(err, 'Login failed. Check your credentials.'))
                } finally {
                  setBusy(false)
                }
              }}
            >
              <div>
                <label className="block text-sm font-medium text-navy mb-1.5">Email address</label>
                <Field icon={Mail} type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-navy">Password</label>
                  <Link to="/forgot-password" className="text-sm text-blue-600 hover:underline">Forgot password?</Link>
                </div>
                <Field icon={Lock} type="password" required placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="group w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
              >
                {busy ? 'Signing in…' : 'Sign In'}
              </button>
            </form>

            <p className="mt-7 text-sm text-center text-slate-500 space-y-1.5">
              <span className="block">
                Don't have a family account?{' '}
                <Link to="/register/family" className="text-blue-600 font-semibold hover:underline">Register</Link>
              </span>
              <span className="block">
                Don't have a volunteer account?{' '}
                <Link to="/register/volunteer" className="text-blue-600 font-semibold hover:underline">Register</Link>
              </span>
            </p>
          </div>

          <p className="mt-6 text-xs text-slate-400 text-center leading-relaxed">
            Volunteers verify their email with a one-time code after registering.
          </p>
        </div>
      </div>
    </div>
  )
}

const registerSteps = [
  { title: 'Your details', icon: User },
  { title: 'Password', icon: Lock },
  { title: 'Review', icon: ShieldCheck },
]

export function RegisterPage() {
  const { role } = useParams<{ role: string }>()
  const isVolunteer = role === 'volunteer'
  const navigate = useNavigate()
  const { register } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value })

  const goTo = (next: number) => {
    setDir(next > step ? 1 : -1)
    setStep(next)
    setError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const validateStep = () => {
    if (step === 0) {
      if (!form.name.trim()) return 'Please enter your full name'
      if (!/^\S+@\S+\.\S+$/.test(form.email)) return 'Please enter a valid email address'
    }
    if (step === 1) {
      if (form.password.length < 8) return 'Password must be at least 8 characters'
      if (form.password !== form.confirm) return 'Passwords do not match'
    }
    return null
  }

  const next = () => {
    const msg = validateStep()
    if (msg) { setError(msg); return }
    goTo(step + 1)
  }

  const submit = async () => {
    if (!consent) { setError('Please accept the consent to continue'); return }
    setBusy(true); setError(null)
    try {
      await register({
        name: form.name, email: form.email, phone: form.phone || undefined,
        password: form.password, role: isVolunteer ? 'volunteer' : 'family',
        consent,
      })
      navigate(isVolunteer ? `/otp-verification?email=${encodeURIComponent(form.email)}` : '/login?registered=family')
    } catch (err) {
      setError(errMsg(err, 'Registration failed. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const progress = ((step + 1) / registerSteps.length) * 100

  return (
    <AuthCard
      title={isVolunteer ? 'Volunteer Registration' : 'Family Registration'}
      subtitle={isVolunteer ? 'Join the authorised volunteer network' : 'Register to report and track a missing person'}
    >
      {/* ============ Step indicator ============ */}
      <div className="mb-8">
        <div className="flex items-center">
          {registerSteps.map((s, i) => {
            const done = i < step
            const active = i === step
            return (
              <div key={s.title} className={`flex items-center ${i < registerSteps.length - 1 ? 'flex-1' : ''}`}>
                <div className="flex flex-col items-center">
                  <div
                    className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300 ${
                      done
                        ? 'bg-blue-600 border-blue-600 text-white scale-100'
                        : active
                          ? 'border-blue-600 text-blue-600 bg-blue-50 scale-110 shadow-md shadow-blue-600/20'
                          : 'border-slate-200 text-slate-400 bg-white'
                    }`}
                  >
                    {done ? <CheckCircle2 size={18} /> : <s.icon size={17} />}
                  </div>
                  <span className={`mt-1.5 text-[11px] font-medium transition-colors duration-300 ${active ? 'text-blue-600' : done ? 'text-navy' : 'text-slate-400'}`}>
                    {s.title}
                  </span>
                </div>
                {i < registerSteps.length - 1 && (
                  <div className="flex-1 mx-2 sm:mx-3 -mt-5 h-0.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ease-out ${i < step ? 'w-full bg-blue-600' : 'w-0'}`}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
        {/* overall progress bar */}
        <div className="mt-4 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full animate-progress transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {error && (
        <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2 animate-fade-up">
          <AlertCircle size={16} className="shrink-0" /> {error}
        </p>
      )}

      {/* ============ Step content ============ */}
      <div key={step} className={dir === 1 ? 'animate-step-forward' : 'animate-step-back'}>
        {step === 0 && (
          <div className="space-y-4">
            <Field icon={User} required placeholder="Full name" value={form.name} onChange={set('name')} autoFocus />
            <Field icon={Mail} type="email" required placeholder="Email address" value={form.email} onChange={set('email')} />
            <Field icon={Phone} type="tel" placeholder="Phone number (optional)" value={form.phone} onChange={set('phone')} />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <Field icon={Lock} type="password" required minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={set('password')} autoFocus />
            <Field icon={Lock} type="password" required minLength={8} placeholder="Confirm password" value={form.confirm} onChange={set('confirm')} />
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors duration-300 ${form.password.length > i * 2 ? 'bg-blue-500' : 'bg-slate-200'}`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-400">Use at least 8 characters with a mix of letters, numbers & symbols.</p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            {/* review summary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 divide-y divide-slate-100">
              {[
                { label: 'Name', value: form.name || '—' },
                { label: 'Email', value: form.email || '—' },
                { label: 'Phone', value: form.phone || 'Not provided' },
                { label: 'Role', value: isVolunteer ? 'Volunteer' : 'Family' },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="text-slate-500">{r.label}</span>
                  <span className="font-medium text-navy truncate ml-4">{r.value}</span>
                </div>
              ))}
            </div>
            <label className="flex items-start gap-3 text-sm text-slate-600 cursor-pointer group">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>
                I consent to the processing of my data and any biometric data I submit, as described in the privacy policy.
              </span>
            </label>
          </div>
        )}
      </div>

      {/* ============ Navigation ============ */}
      <div className="mt-7 flex gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => goTo(step - 1)}
            className="inline-flex items-center gap-1.5 border-2 border-navy/10 hover:border-navy/30 text-navy font-semibold px-5 py-3 rounded-xl transition-colors"
          >
            <ArrowLeft size={16} /> Back
          </button>
        )}
        {step < 2 ? (
          <button
            type="button"
            onClick={next}
            className="group flex-1 inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
          >
            Continue <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={busy || !consent}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:hover:translate-y-0 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
          >
            {busy ? 'Creating account…' : isVolunteer ? 'Register & Verify Email' : 'Create Account'}
            {!busy && <ArrowRight size={17} />}
          </button>
        )}
      </div>

      <p className="mt-6 text-sm text-center text-slate-500">
        Already registered?{' '}
        <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
      </p>
    </AuthCard>
  )
}

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'email' | 'otp' | 'done'>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <AuthCard title="Reset password" subtitle={step === 'email' ? "We'll email you a reset code" : step === 'otp' ? 'Enter the code and choose a new password' : 'Password updated'}>
      {error && <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      {step === 'email' && (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault(); setBusy(true); setError(null)
            try {
              await api.post('/auth/forgot-password', { email })
              setStep('otp')
            } catch (err) { setError(errMsg(err, 'Request failed')) }
            finally { setBusy(false) }
          }}
        >
          <Field icon={Mail} type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg">Send Reset Code</button>
          <Link to="/login" className="block text-center text-sm text-blue-600 hover:underline">Back to sign in</Link>
        </form>
      )}
      {step === 'otp' && (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault(); setBusy(true); setError(null)
            try {
              await api.post('/auth/reset-password', { email, otp, new_password: password })
              setStep('done')
            } catch (err) { setError(errMsg(err, 'Reset failed')) }
            finally { setBusy(false) }
          }}
        >
          <Field icon={Lock} required placeholder="6-digit code" value={otp} onChange={(e) => setOtp(e.target.value)} />
          <Field icon={Lock} type="password" required minLength={8} placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="submit" disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg">Reset Password</button>
        </form>
      )}
      {step === 'done' && (
        <div className="text-center py-4">
          <p className="text-sm text-slate-600">Your password has been updated.</p>
          <button onClick={() => navigate('/login')} className="mt-4 inline-flex items-center gap-1 text-sm text-blue-600 hover:underline">
            <ArrowLeft size={14} /> Back to sign in
          </button>
        </div>
      )}
    </AuthCard>
  )
}

export function OTPVerificationPage() {
  const navigate = useNavigate()
  const { hydrate } = useAuth()
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [verified, setVerified] = useState(false)
  const [shake, setShake] = useState(0)
  const [resendIn, setResendIn] = useState(0)
  const busyRef = useRef(false)

  const code = otp.join('')
  const emptyOtp = () => ['', '', '', '', '', '']

  const setDigit = (i: number, v: string) => {
    if (!/^\d?$/.test(v)) return
    const next = [...otp]
    next[i] = v
    setOtp(next)
    if (v && i < 5) document.getElementById(`otp-${i + 1}`)?.focus()
    const nextCode = next.join('')
    if (nextCode.length === 6) setTimeout(() => verify(nextCode), 280)
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!text) return
    e.preventDefault()
    const next = emptyOtp()
    text.split('').forEach((ch, i) => { next[i] = ch })
    setOtp(next)
    setError(null)
    const last = Math.min(text.length, 5)
    document.getElementById(`otp-${last}`)?.focus()
    if (text.length === 6) setTimeout(() => verify(text), 280)
  }

  const verify = async (codeStr = code) => {
    if (busyRef.current || codeStr.length !== 6) return
    busyRef.current = true
    setBusy(true); setError(null)
    try {
      const { data } = await api.post('/auth/verify-otp', { email, otp: codeStr })
      if (data.tokens) {
        const u = await hydrate(data.tokens.access_token, data.tokens.refresh_token)
        setVerified(true)
        setTimeout(() => navigate(roleHome[u.role]), 1100)
      } else {
        navigate('/login?registered=volunteer')
      }
    } catch (err) {
      setError(errMsg(err, 'Verification failed — check the code and try again.'))
      setOtp(emptyOtp())
      setShake((s) => s + 1)
      document.getElementById('otp-0')?.focus()
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  if (verified) {
    return (
      <AuthCard title="Verified" subtitle="Redirecting you to your dashboard">
        <div className="flex flex-col items-center py-8">
          <div className="relative">
            <div className="h-24 w-24 rounded-full bg-emerald-100 flex items-center justify-center animate-verified-glow">
              <CheckCircle2 size={52} className="text-emerald-600 animate-check-pop" />
            </div>
          </div>
          <p className="mt-6 text-sm font-medium text-slate-500 animate-fade-up">
            Identity confirmed — welcome aboard.
          </p>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Verify your identity" subtitle="Enter the 6-digit code sent to your email">
      {error && (
        <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2 animate-fade-up">
          <AlertCircle size={16} className="shrink-0" /> {error}
        </p>
      )}
      <form
        className="space-y-6"
        onSubmit={(e) => { e.preventDefault(); verify() }}
      >
        <div>
          <label className="block text-sm font-medium text-navy mb-1.5">Email</label>
          <Field icon={Mail} type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        {/* OTP boxes */}
        <div key={shake} className={shake > 0 ? 'animate-shake' : ''} onPaste={handlePaste}>
          <div className="flex justify-center gap-2 sm:gap-2.5">
            {otp.map((d, i) => (
              <input
                key={`${i}-${d}`}
                id={`otp-${i}`}
                value={d}
                onChange={(e) => setDigit(i, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' && !d && i > 0) {
                    document.getElementById(`otp-${i - 1}`)?.focus()
                  }
                  if (e.key === 'ArrowLeft' && i > 0) document.getElementById(`otp-${i - 1}`)?.focus()
                  if (e.key === 'ArrowRight' && i < 5) document.getElementById(`otp-${i + 1}`)?.focus()
                }}
                className={`h-14 w-11 sm:w-12 text-center text-xl font-bold rounded-xl border-2 bg-white text-navy caret-blue-600 outline-none transition-all duration-200 ${
                  d
                    ? 'border-blue-500 bg-blue-50/60 shadow-sm shadow-blue-600/10'
                    : 'border-slate-200 hover:border-slate-300'
                } focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15`}
                maxLength={1}
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                disabled={busy || verified}
              />
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-slate-400">Tip: paste the full code or use arrow keys to navigate</p>
        </div>

        <button
          type="submit"
          disabled={busy || code.length !== 6}
          className="group w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:hover:translate-y-0 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5"
        >
          {busy ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Verifying…
            </>
          ) : (
            <>
              Verify & Continue <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>

        <p className="text-center text-sm text-slate-500">
          Didn't receive it?{' '}
          {resendIn > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-slate-400 bg-slate-100 px-3 py-1 rounded-full text-xs font-medium">
              Resend in {resendIn}s
            </span>
          ) : (
            <button
              type="button"
              className="text-blue-600 font-semibold hover:underline"
              onClick={async () => {
                try {
                  await api.post('/auth/request-otp', { email })
                  setResendIn(60)
                  const t = setInterval(() => setResendIn((s) => s - 1), 1000)
                  setTimeout(() => clearInterval(t), 61000)
                } catch { setError('Could not resend code') }
              }}
            >
              Resend code
            </button>
          )}
        </p>
      </form>
    </AuthCard>
  )
}
