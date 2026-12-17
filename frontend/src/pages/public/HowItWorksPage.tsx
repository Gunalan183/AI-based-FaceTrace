import { UserPlus, Camera, Cpu, Bell, CheckCircle2, ShieldCheck, BarChart3 } from 'lucide-react'
import { Link } from 'react-router-dom'

const workflows = [
  {
    title: 'Workflow 1 — Family Registration',
    icon: UserPlus,
    steps: [
      'Family registers an account and logs in.',
      'Registers a missing person with photograph and details.',
      'MTCNN detects the face; FaceNet extracts a facial embedding.',
      'Embedding and record are stored securely.',
    ],
  },
  {
    title: 'Workflow 2 — Volunteer Identification',
    icon: Camera,
    steps: [
      'Volunteer registers / is authorised, logs in with OTP.',
      'Uploads a found-person photograph and basic information.',
      'MTCNN detection → FaceNet extraction → cosine similarity.',
      'Potential matches are ranked and the family is notified.',
    ],
  },
  {
    title: 'Workflow 3 — Family Verification',
    icon: CheckCircle2,
    steps: [
      'Family receives a match notification and reviews photos.',
      'Family approves or rejects the potential match.',
      'Status updates; volunteer is notified of the outcome.',
      'Permitted contact details are released only after approval.',
    ],
  },
  {
    title: 'Workflow 4 — False Match Analysis',
    icon: BarChart3,
    steps: [
      'Rejected candidates are stored with rejection feedback.',
      'Possible reasons (blur, lighting, angle, etc.) are recorded.',
      'False Match History and analytics dashboards are updated.',
      'Metrics support model evaluation — no automatic retraining.',
    ],
  },
]

const pipeline = [
  { icon: Camera, label: 'Photo Upload', desc: 'Validated JPEG/PNG with size and face checks' },
  { icon: Cpu, label: 'MTCNN Detection', desc: 'Face bounding boxes and quality assessment' },
  { icon: Cpu, label: 'FaceNet Embedding', desc: '512-d facial feature vector extraction' },
  { icon: CheckCircle2, label: 'Cosine Similarity', desc: 'Ranked candidate matches above threshold' },
  { icon: Bell, label: 'Family Review', desc: 'Human approve/reject decision' },
  { icon: ShieldCheck, label: 'Controlled Release', desc: 'Details shared only after approval' },
]

export function HowItWorksPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
      <h1 className="text-4xl font-bold text-navy font-display">How FaceTrace Works</h1>
      <p className="mt-3 text-slate-600 max-w-2xl">
        Four coordinated workflows connect families, volunteers, and the AI matching pipeline —
        with privacy controls at every stage.
      </p>

      {/* AI pipeline */}
      <div className="mt-12">
        <h2 className="text-xl font-semibold text-navy">The AI Matching Pipeline</h2>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {pipeline.map((p, i) => (
            <div key={p.label} className="bg-white rounded-xl border border-slate-200 p-4 text-center shadow-sm relative">
              <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 w-fit mx-auto"><p.icon size={20} /></div>
              <p className="mt-2 text-sm font-semibold text-navy">{p.label}</p>
              <p className="mt-1 text-xs text-slate-500">{p.desc}</p>
              {i < pipeline.length - 1 && (
                <span className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 text-slate-300">→</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Workflows */}
      <div className="mt-14 grid md:grid-cols-2 gap-6">
        {workflows.map((w) => (
          <div key={w.title} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-navy text-blue-300"><w.icon size={20} /></div>
              <h3 className="font-semibold text-navy">{w.title}</h3>
            </div>
            <ol className="mt-4 space-y-2">
              {w.steps.map((s, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-600">
                  <span className="flex-shrink-0 h-5 w-5 rounded-full bg-blue-50 text-blue-600 text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      <div className="mt-12 text-center">
        <Link to="/register/family" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg">
          Get Started
        </Link>
      </div>
    </div>
  )
}
