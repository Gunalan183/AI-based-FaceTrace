import { Link } from 'react-router-dom'
import {
  ScanFace, ShieldCheck, Users, Bell, CheckCircle2,
  ArrowRight, HeartHandshake, Eye, Lock,
} from 'lucide-react'

const features = [
  { icon: ScanFace, title: 'AI Face Matching', desc: 'MTCNN detection and FaceNet embeddings compared with cosine similarity to surface potential matches.' },
  { icon: Users, title: 'Family-Controlled Verification', desc: 'Only the registered family can approve or reject a potential match before any details are shared.' },
  { icon: Bell, title: 'Instant Notifications', desc: 'Families and volunteers are notified at every step of the verification workflow.' },
  { icon: ShieldCheck, title: 'Privacy First', desc: 'Biometric data is encrypted, access-controlled, and never exposed through public URLs.' },
]

const steps = [
  { n: '01', title: 'Register', desc: 'Families register a missing person with a photograph. Volunteers register and verify via OTP.' },
  { n: '02', title: 'Match', desc: 'Volunteers upload found-person photos. The AI pipeline detects faces and computes similarity scores.' },
  { n: '03', title: 'Verify', desc: 'Families review potential matches with photos and quality warnings, then approve or reject.' },
]

export function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-navy via-navy to-blue-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 md:py-28 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-200 text-xs font-semibold px-3 py-1 rounded-full">
              <ScanFace size={14} /> AI-Powered Identification
            </span>
            <h1 className="mt-4 text-4xl md:text-5xl font-bold font-display leading-tight">
              Reuniting families through intelligent face matching
            </h1>
            <p className="mt-4 text-slate-300 text-lg max-w-lg">
              FaceTrace helps families register missing persons and authorised volunteers
              upload found-person photographs — with deep-learning matching and
              human-verified confirmation every step of the way.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/register/family" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3 rounded-lg">
                Register a Missing Person <ArrowRight size={18} />
              </Link>
              <Link to="/register/volunteer" className="inline-flex items-center gap-2 border border-slate-500 hover:border-white text-white font-semibold px-6 py-3 rounded-lg">
                Become a Volunteer
              </Link>
            </div>
          </div>
          <div className="hidden md:flex justify-center">
            <div className="bg-white/10 backdrop-blur rounded-2xl border border-white/10 p-8 w-full max-w-sm">
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 rounded-full bg-blue-500/30 flex items-center justify-center">
                  <ScanFace size={30} className="text-blue-200" />
                </div>
                <div>
                  <p className="font-semibold">Potential Match</p>
                  <p className="text-xs text-slate-300">Similarity 0.87 · Pending family review</p>
                </div>
              </div>
              <div className="mt-6 space-y-3">
                {['MTCNN face detection', 'FaceNet embeddings', 'Cosine similarity ranking', 'Family approval gate'].map((s) => (
                  <div key={s} className="flex items-center gap-2 text-sm text-slate-200">
                    <CheckCircle2 size={16} className="text-green-400" /> {s}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-3xl font-bold text-navy font-display text-center">How It Works</h2>
        <div className="mt-10 grid md:grid-cols-3 gap-6">
          {steps.map((s) => (
            <div key={s.n} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <span className="text-4xl font-bold text-blue-600/20 font-display">{s.n}</span>
              <h3 className="mt-2 text-lg font-semibold text-navy">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-500">{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="text-center mt-8">
          <Link to="/how-it-works" className="text-blue-600 font-medium text-sm hover:underline inline-flex items-center gap-1">
            See the full workflow <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-3xl font-bold text-navy font-display text-center">Built for trust and privacy</h2>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => (
              <div key={f.title} className="p-5 rounded-xl hover:shadow-md transition-shadow">
                <div className="p-3 rounded-lg bg-blue-50 text-blue-600 w-fit"><f.icon size={22} /></div>
                <h3 className="mt-4 font-semibold text-navy">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-navy rounded-2xl p-8 md:p-12 text-white grid md:grid-cols-2 gap-8 items-center">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold font-display">Privacy is non-negotiable</h2>
            <p className="mt-3 text-slate-300">
              Face embeddings are treated as sensitive biometric data. Access is role-based,
              audit-logged, and personal details are released to volunteers only after explicit
              family approval.
            </p>
            <Link to="/about" className="mt-6 inline-flex items-center gap-2 text-blue-300 font-medium hover:text-blue-200">
              Learn more about our approach <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Lock, label: 'Encrypted storage' },
              { icon: ShieldCheck, label: 'Role-based access' },
              { icon: Eye, label: 'Audit logging' },
              { icon: HeartHandshake, label: 'Family-controlled release' },
            ].map((i) => (
              <div key={i.label} className="bg-white/10 rounded-xl p-4 flex flex-col items-center gap-2 text-center">
                <i.icon size={24} className="text-blue-300" />
                <span className="text-sm">{i.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 text-center">
        <h2 className="text-3xl font-bold text-navy font-display">Ready to help?</h2>
        <p className="mt-2 text-slate-500">Whether you're family or a volunteer, FaceTrace makes the process clear and secure.</p>
        <div className="mt-6 flex justify-center gap-4">
          <Link to="/register/family" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg">Family Registration</Link>
          <Link to="/register/volunteer" className="border border-slate-300 hover:bg-slate-100 text-navy font-semibold px-6 py-3 rounded-lg">Volunteer Registration</Link>
        </div>
      </section>
    </div>
  )
}
