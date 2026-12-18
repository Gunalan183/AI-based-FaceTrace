import { Link } from 'react-router-dom'
import {
  UserPlus, Camera, Bell, CheckCircle2, ShieldCheck, BarChart3,
  ScanFace, ArrowRight, GitCompareArrows, Layers, Lock, Users, ChevronRight,
} from 'lucide-react'

const pipeline = [
  { icon: Camera, label: 'Photo Upload', desc: 'Validated JPEG/PNG with size and face checks' },
  { icon: ScanFace, label: 'MTCNN Detection', desc: 'Face bounding boxes and quality assessment' },
  { icon: Layers, label: 'FaceNet Embedding', desc: '512-d facial feature vector extraction' },
  { icon: GitCompareArrows, label: 'Cosine Similarity', desc: 'Ranked candidate matches above threshold' },
  { icon: Bell, label: 'Family Review', desc: 'Human approve/reject decision' },
  { icon: ShieldCheck, label: 'Controlled Release', desc: 'Details shared only after approval' },
]

const workflows = [
  {
    title: 'Family Registration',
    icon: UserPlus,
    tag: 'For families',
    accent: 'bg-blue-50 text-blue-600 border-blue-200',
    tile: 'bg-blue-600',
    steps: [
      'Family registers an account and logs in.',
      'Registers a missing person with photograph and details.',
      'MTCNN detects the face; FaceNet extracts a facial embedding.',
      'Embedding and record are stored securely.',
    ],
  },
  {
    title: 'Volunteer Identification',
    icon: Camera,
    tag: 'For volunteers',
    accent: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    tile: 'bg-emerald-600',
    steps: [
      'Volunteer registers / is authorised, logs in with OTP.',
      'Uploads a found-person photograph and basic information.',
      'MTCNN detection → FaceNet extraction → cosine similarity.',
      'Potential matches are ranked and the family is notified.',
    ],
  },
  {
    title: 'Family Verification',
    icon: CheckCircle2,
    tag: 'The decision point',
    accent: 'bg-amber-50 text-amber-600 border-amber-200',
    tile: 'bg-amber-500',
    steps: [
      'Family receives a match notification and reviews photos.',
      'Family approves or rejects the potential match.',
      'Status updates; volunteer is notified of the outcome.',
      'Permitted contact details are released only after approval.',
    ],
  },
  {
    title: 'False Match Analysis',
    icon: BarChart3,
    tag: 'Continuous improvement',
    accent: 'bg-violet-50 text-violet-600 border-violet-200',
    tile: 'bg-violet-600',
    steps: [
      'Rejected candidates are stored with rejection feedback.',
      'Possible reasons (blur, lighting, angle, etc.) are recorded.',
      'False Match History and analytics dashboards are updated.',
      'Metrics support model evaluation — no automatic retraining.',
    ],
  },
]

export function HowItWorksPage() {
  return (
    <div>
      {/* ============ HERO ============ */}
      <section className="relative -mt-16 overflow-hidden bg-navy text-white">
        <div className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -bottom-52 -left-32 w-[480px] h-[480px] rounded-full bg-cyan-500/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-20 md:pt-24 md:pb-28">
          <span className="inline-flex items-center gap-2 bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-semibold px-3.5 py-1.5 rounded-full">
            <ScanFace size={14} /> The full workflow
          </span>
          <h1 className="mt-6 text-4xl md:text-5xl lg:text-[3.4rem] font-bold font-display leading-[1.08] tracking-tight">
            How FaceTrace<br />
            <span className="text-blue-400">works.</span>
          </h1>
          <p className="mt-5 text-slate-300 text-lg max-w-2xl leading-relaxed">
            Four coordinated workflows connect families, volunteers, and the AI
            matching pipeline — with privacy controls at every stage.
          </p>

          {/* pipeline summary chips */}
          <div className="mt-10 flex flex-wrap gap-2">
            {['MTCNN', 'FaceNet', 'Cosine similarity', 'Family approval'].map((s, i) => (
              <span key={s} className="inline-flex items-center gap-2 text-xs font-medium bg-white/5 border border-white/10 text-slate-300 px-3 py-1.5 rounded-lg">
                <CheckCircle2 size={12} className="text-emerald-400" />
                <span className="text-slate-500 font-display">{i + 1}</span> {s}
              </span>
            ))}
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-b from-transparent to-slate-50" />
      </section>

      {/* ============ AI PIPELINE ============ */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">The engine</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold text-navy font-display">The AI matching pipeline</h2>
          <p className="mt-3 text-slate-500">Six stages turn a submitted photograph into a human-reviewed candidate match.</p>
        </div>

        <div className="mt-12 relative">
          <div className="hidden lg:block absolute top-8 left-[8%] right-[8%] h-px bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200" />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {pipeline.map((p) => (
              <div key={p.label} className="relative bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-blue-200 transition-all">
                <div className="p-3 rounded-xl bg-blue-50 text-blue-600 w-fit mx-auto">
                  <p.icon size={22} />
                </div>
                <p className="mt-3 text-sm font-semibold text-navy">{p.label}</p>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ WORKFLOWS ============ */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">The workflows</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-navy font-display">Four workflows, one goal</h2>
            <p className="mt-3 text-slate-500">Every step is logged, every release is approved, every rejection teaches the system.</p>
          </div>

          <div className="mt-12 grid md:grid-cols-2 gap-6">
            {workflows.map((w) => (
              <div key={w.title} className="group bg-slate-50/60 rounded-2xl border border-slate-200 p-7 hover:bg-white hover:shadow-lg hover:-translate-y-1 transition-all">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-xl text-white flex items-center justify-center shadow-lg ${w.tile} shadow-slate-900/10`}>
                      <w.icon size={22} />
                    </div>
                    <h3 className="font-semibold text-navy text-lg">{w.title}</h3>
                  </div>
                  <span className={`text-[11px] font-semibold border px-2.5 py-1 rounded-full whitespace-nowrap ${w.accent}`}>
                    {w.tag}
                  </span>
                </div>
                <ol className="mt-5 space-y-2.5">
                  {w.steps.map((s, i) => (
                    <li key={i} className="flex gap-3 text-sm text-slate-600 leading-relaxed">
                      <span className="flex-shrink-0 h-6 w-6 rounded-full bg-white border border-slate-200 text-blue-600 text-xs font-bold flex items-center justify-center shadow-sm">
                        {i + 1}
                      </span>
                      {s}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ PRIVACY NOTE ============ */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="relative overflow-hidden bg-navy rounded-3xl p-8 md:p-14 text-white">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-blue-200 text-xs font-semibold px-3 py-1.5 rounded-full">
                <Lock size={13} /> Privacy at every stage
              </span>
              <h2 className="mt-4 text-2xl md:text-4xl font-bold font-display leading-tight">
                Nothing is shared without a family's yes.
              </h2>
              <p className="mt-4 text-slate-300 leading-relaxed max-w-lg">
                Volunteers upload photos and basic details only. Contact
                information stays hidden until a family explicitly approves a
                match — and biometric embeddings never leave the server.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: ShieldCheck, label: 'Approval-gated release' },
                { icon: Lock, label: 'Embeddings stay server-side' },
                { icon: Users, label: 'Role-based access' },
                { icon: CheckCircle2, label: 'Full audit logging' },
              ].map((i) => (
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

      {/* ============ CTA ============ */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-24 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-navy font-display">Ready to get started?</h2>
        <p className="mt-3 text-slate-500 max-w-xl mx-auto">
          Register a missing person, or volunteer your time — either way you're
          part of the search.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link to="/register/family" className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-7 py-3.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5">
            Family Registration <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link to="/register/volunteer" className="inline-flex items-center gap-2 border-2 border-navy/15 hover:border-navy/40 text-navy font-semibold px-7 py-3.5 rounded-xl transition-colors">
            Volunteer Registration <ChevronRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  )
}
