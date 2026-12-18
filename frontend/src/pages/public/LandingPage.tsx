import { Link } from 'react-router-dom'
import {
  ScanFace, ShieldCheck, Users, Bell, CheckCircle2,
  ArrowRight, HeartHandshake, Eye, Lock, Fingerprint,
  ImagePlus, GitCompareArrows, BadgeCheck, ChevronRight,
} from 'lucide-react'

const pipeline = ['MTCNN detection', 'FaceNet embeddings', 'Cosine similarity', 'Family approval']

const steps = [
  {
    n: '01', title: 'Register', icon: ImagePlus,
    desc: 'Families register a missing person with a photograph. Volunteers create an account and verify via OTP.',
  },
  {
    n: '02', title: 'Match', icon: GitCompareArrows,
    desc: 'Volunteers upload found-person photos. The AI pipeline detects faces and computes similarity scores against every registered person.',
  },
  {
    n: '03', title: 'Verify', icon: BadgeCheck,
    desc: 'The family reviews each potential match with photos and quality warnings, then approves or rejects — nothing is confirmed automatically.',
  },
]

const features = [
  { icon: ScanFace, title: 'Deep-Learning Face Matching', desc: 'MTCNN detection and FaceNet embeddings ranked by cosine similarity to surface credible candidates.' },
  { icon: Users, title: 'Human-in-the-Loop Verification', desc: 'Only the registered family can approve or reject a potential match before any details are shared.' },
  { icon: Bell, title: 'Real-Time Notifications', desc: 'Families and volunteers are notified at every step — new matches, decisions, and account events.' },
  { icon: ShieldCheck, title: 'Privacy by Design', desc: 'Biometric vectors stay server-side, photos require authentication, and access is fully audit-logged.' },
]

const trust = [
  { icon: Lock, label: 'Encrypted storage' },
  { icon: Fingerprint, label: 'Role-based access' },
  { icon: Eye, label: 'Audit logging' },
  { icon: HeartHandshake, label: 'Family-controlled release' },
]

export function LandingPage() {
  return (
    <div>
      {/* ============ HERO ============ */}
      <section className="relative -mt-16 overflow-hidden bg-navy text-white">
        {/* ambient glows */}
        <div className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -bottom-52 -left-32 w-[480px] h-[480px] rounded-full bg-cyan-500/10 blur-3xl" />
        {/* faint grid */}
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 md:pt-24 md:pb-28 grid lg:grid-cols-[1.1fr_0.9fr] gap-14 items-center">
          {/* Copy */}
          <div>
            <span className="inline-flex items-center gap-2 bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-semibold px-3.5 py-1.5 rounded-full">
              <ScanFace size={14} /> AI-Assisted · Human-Verified
            </span>
            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-[3.4rem] font-bold font-display leading-[1.08] tracking-tight">
              Every face back to<br />
              <span className="text-blue-400">its family.</span>
            </h1>
            <p className="mt-5 text-slate-300 text-lg max-w-xl leading-relaxed">
              FaceTrace helps families register missing persons and volunteers
              upload found-person photographs — deep-learning matching narrows the
              search, and only the family can confirm a match.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/register/family"
                className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3.5 rounded-xl shadow-lg shadow-blue-900/40 transition-all hover:-translate-y-0.5"
              >
                Register a Missing Person
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/register/volunteer"
                className="inline-flex items-center gap-2 border border-white/25 hover:border-white/60 hover:bg-white/5 text-white font-semibold px-6 py-3.5 rounded-xl transition-colors"
              >
                Become a Volunteer
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-400">
              {['No automatic identification', 'Family approval required', 'Biometric data protected'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-400" /> {t}
                </span>
              ))}
            </div>
          </div>

          {/* Visual — match card composition */}
          <div className="relative hidden lg:block">
            <div className="absolute -inset-6 bg-gradient-to-tr from-blue-600/25 to-transparent rounded-3xl blur-2xl" />
            <div className="relative bg-white/[0.07] backdrop-blur border border-white/15 rounded-2xl p-6 shadow-2xl">
              {/* header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-blue-500/25 border border-blue-400/30 flex items-center justify-center">
                    <ScanFace size={24} className="text-blue-300" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Potential Match</p>
                    <p className="text-xs text-slate-400">M-2026-0042 · Awaiting review</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30 px-2.5 py-1 rounded-full">
                  Pending
                </span>
              </div>

              {/* similarity bar */}
              <div className="mt-5">
                <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                  <span>Cosine similarity</span><span className="font-semibold text-blue-300">0.87</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-[87%] rounded-full bg-gradient-to-r from-blue-500 to-cyan-400" />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">Threshold 0.50 · score is a candidate signal, not proof of identity</p>
              </div>

              {/* pipeline chips */}
              <div className="mt-5 flex flex-wrap gap-2">
                {pipeline.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-white/5 border border-white/10 text-slate-300 px-2.5 py-1 rounded-md">
                    <CheckCircle2 size={12} className="text-emerald-400" /> {s}
                  </span>
                ))}
              </div>
            </div>

            {/* floating chips */}
            <div className="absolute -left-8 top-8 bg-white text-navy rounded-xl shadow-xl px-4 py-3 flex items-center gap-3 animate-pulse">
              <div className="h-9 w-9 rounded-lg bg-emerald-100 flex items-center justify-center"><BadgeCheck size={18} className="text-emerald-600" /></div>
              <div>
                <p className="text-xs text-slate-500">Match approved</p>
                <p className="text-sm font-bold">Family verified</p>
              </div>
            </div>
            <div className="absolute -right-6 bottom-10 bg-white text-navy rounded-xl shadow-xl px-4 py-3 flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-blue-100 flex items-center justify-center"><Bell size={18} className="text-blue-600" /></div>
              <div>
                <p className="text-xs text-slate-500">Notification sent</p>
                <p className="text-sm font-bold">Family alerted</p>
              </div>
            </div>
          </div>
        </div>

        {/* bottom fade into next section */}
        <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-b from-transparent to-slate-50" />
      </section>

      {/* ============ STATS STRIP ============ */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 -mt-10">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg shadow-slate-200/60 grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-100">
          {[
            { v: '512-d', l: 'Face embeddings' },
            { v: '3', l: 'Verified roles' },
            { v: '0', l: 'Auto-confirmations' },
            { v: '100%', l: 'Human-approved matches' },
          ].map((s) => (
            <div key={s.l} className="px-5 py-6 text-center">
              <p className="text-2xl md:text-3xl font-bold text-navy font-display">{s.v}</p>
              <p className="text-xs text-slate-500 mt-1 uppercase tracking-wide">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">How it works</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold text-navy font-display">Three steps to a verified match</h2>
          <p className="mt-3 text-slate-500">The AI does the searching — the family does the deciding.</p>
        </div>
        <div className="mt-12 relative grid md:grid-cols-3 gap-6">
          <div className="hidden md:block absolute top-8 left-[16%] right-[16%] h-px bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200" />
          {steps.map((s) => (
            <div key={s.n} className="relative bg-white rounded-2xl border border-slate-200 p-7 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-navy text-white flex items-center justify-center shadow-lg shadow-navy/20">
                  <s.icon size={24} />
                </div>
                <span className="text-5xl font-bold text-slate-100 font-display leading-none">{s.n}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-navy">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-500 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link to="/how-it-works" className="inline-flex items-center gap-1.5 text-blue-600 font-semibold text-sm hover:gap-2.5 transition-all">
            See the full workflow <ChevronRight size={16} />
          </Link>
        </div>
      </section>

      {/* ============ FEATURES ============ */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">Why FaceTrace</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-navy font-display">Built for trust and privacy</h2>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f) => (
              <div key={f.title} className="group p-6 rounded-2xl border border-slate-200 hover:border-blue-200 hover:shadow-lg transition-all">
                <div className="p-3 rounded-xl bg-blue-50 text-blue-600 w-fit group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <f.icon size={22} />
                </div>
                <h3 className="mt-4 font-semibold text-navy">{f.title}</h3>
                <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ PRIVACY ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="relative overflow-hidden bg-navy rounded-3xl p-8 md:p-14 text-white">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="relative grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-blue-200 text-xs font-semibold px-3 py-1.5 rounded-full">
                <Lock size={13} /> Privacy is non-negotiable
              </span>
              <h2 className="mt-4 text-2xl md:text-4xl font-bold font-display leading-tight">
                Your biometric data stays yours.
              </h2>
              <p className="mt-4 text-slate-300 leading-relaxed max-w-lg">
                Face embeddings are treated as sensitive biometric data — stored
                server-side, never exposed through APIs or public URLs. Access is
                role-based, every sensitive action is audit-logged, and personal
                details are released to volunteers only after explicit family
                approval.
              </p>
              <Link to="/about" className="mt-7 inline-flex items-center gap-2 text-blue-300 font-semibold hover:text-blue-200 transition-colors">
                Learn more about our approach <ArrowRight size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {trust.map((i) => (
                <div key={i.label} className="bg-white/[0.07] border border-white/10 rounded-2xl p-5 flex flex-col items-center gap-3 text-center hover:bg-white/[0.12] transition-colors">
                  <div className="h-11 w-11 rounded-xl bg-blue-500/20 flex items-center justify-center">
                    <i.icon size={22} className="text-blue-300" />
                  </div>
                  <span className="text-sm font-medium">{i.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ FINAL CTA ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-24">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-navy font-display">Ready to make a difference?</h2>
          <p className="mt-3 text-slate-500">
            Whether you're searching for a loved one or volunteering your time,
            FaceTrace makes the process clear, fast, and secure.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/register/family" className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-7 py-3.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5">
              <Users size={18} /> I'm looking for someone
            </Link>
            <Link to="/register/volunteer" className="inline-flex items-center gap-2 border-2 border-navy/15 hover:border-navy/40 text-navy font-semibold px-7 py-3.5 rounded-xl transition-colors">
              <Eye size={18} /> I want to volunteer
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
