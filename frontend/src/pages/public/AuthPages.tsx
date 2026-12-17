import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ScanFace, Mail, Lock, User, Phone, ArrowLeft, AlertCircle } from 'lucide-react'
import { api } from '../../services/api'
import { useAuth, roleHome } from '../../contexts/AuthContext'
import { errMsg } from '../../utils/errors'

function AuthCard({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 font-display font-bold text-2xl text-navy mb-8">
          <ScanFace className="text-blue-600" size={30} /> FaceTrace
        </Link>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
          <h1 className="text-2xl font-bold text-navy font-display">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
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

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [params] = useSearchParams()

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to your FaceTrace account">
      {params.get('registered') === 'volunteer' && (
        <p className="mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
          Registration received — check your email for a verification code.
        </p>
      )}
      {error && (
        <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
          <AlertCircle size={15} /> {error}
        </p>
      )}
      <form
        className="space-y-4"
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
        <Field icon={Mail} type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field icon={Lock} type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-blue-600 hover:underline">Forgot password?</Link>
        </div>
        <button type="submit" disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg">
          {busy ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
      <p className="mt-6 text-sm text-center text-slate-500">
        Don't have an account?{' '}
        <Link to="/register/family" className="text-blue-600 font-medium hover:underline">Register</Link>
      </p>
      <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-400 text-center">
        Volunteers verify their email with a one-time code after registering.
      </div>
    </AuthCard>
  )
}

export function RegisterPage() {
  const { role } = useParams<{ role: string }>()
  const isVolunteer = role === 'volunteer'
  const navigate = useNavigate()
  const { register } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value })

  return (
    <AuthCard
      title={isVolunteer ? 'Volunteer Registration' : 'Family Registration'}
      subtitle={isVolunteer ? 'Join the authorised volunteer network' : 'Register to report and track a missing person'}
    >
      {error && (
        <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
          <AlertCircle size={15} /> {error}
        </p>
      )}
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (form.password !== form.confirm) {
            setError('Passwords do not match')
            return
          }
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
        }}
      >
        <Field icon={User} required placeholder="Full name" value={form.name} onChange={set('name')} />
        <Field icon={Mail} type="email" required placeholder="Email address" value={form.email} onChange={set('email')} />
        <Field icon={Phone} type="tel" placeholder="Phone number" value={form.phone} onChange={set('phone')} />
        <Field icon={Lock} type="password" required minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={set('password')} />
        <Field icon={Lock} type="password" required minLength={8} placeholder="Confirm password" value={form.confirm} onChange={set('confirm')} />
        <label className="flex items-start gap-2 text-xs text-slate-500">
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
          I consent to the processing of my data and any biometric data I submit, as described in the privacy policy.
        </label>
        <button type="submit" disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg">
          {busy ? 'Creating account…' : isVolunteer ? 'Register & Verify Email' : 'Create Account'}
        </button>
      </form>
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
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [resendIn, setResendIn] = useState(0)

  const setDigit = (i: number, v: string) => {
    if (!/^\d?$/.test(v)) return
    const next = [...otp]
    next[i] = v
    setOtp(next)
    if (v && i < 5) document.getElementById(`otp-${i + 1}`)?.focus()
  }

  const code = otp.join('')

  return (
    <AuthCard title="Verify your identity" subtitle="Enter the 6-digit code sent to your email">
      {error && <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      <form
        className="space-y-6"
        onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setError(null)
          try {
            const { data } = await api.post('/auth/verify-otp', { email, otp: code })
            if (data.tokens) {
              localStorage.setItem('ft_access_token', data.tokens.access_token)
              localStorage.setItem('ft_refresh_token', data.tokens.refresh_token)
              const me = await api.get('/auth/me')
              localStorage.setItem('ft_user', JSON.stringify(me.data))
              navigate('/volunteer')
            } else if (data.pending_authorisation) {
              setError('Email verified — your account is awaiting admin authorisation.')
            } else {
              navigate('/login?registered=volunteer')
            }
          } catch (err) {
            setError(errMsg(err, 'Verification failed'))
          } finally {
            setBusy(false)
          }
        }}
      >
        <div>
          <label className="block text-sm font-medium text-navy mb-1">Email</label>
          <Field icon={Mail} type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="flex justify-center gap-2">
          {otp.map((d, i) => (
            <input
              key={i}
              id={`otp-${i}`}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !d && i > 0) document.getElementById(`otp-${i - 1}`)?.focus()
              }}
              className="h-12 w-11 text-center text-lg font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              maxLength={1}
              inputMode="numeric"
            />
          ))}
        </div>
        <button type="submit" disabled={busy || code.length !== 6} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg">
          {busy ? 'Verifying…' : 'Verify & Continue'}
        </button>
        <p className="text-center text-sm text-slate-500">
          Didn't receive it?{' '}
          {resendIn > 0 ? (
            <span className="text-slate-400">Resend in {resendIn}s</span>
          ) : (
            <button
              type="button"
              className="text-blue-600 font-medium hover:underline"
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
