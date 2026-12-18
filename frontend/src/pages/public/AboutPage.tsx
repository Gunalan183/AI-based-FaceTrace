import { Link } from 'react-router-dom'
import {
  Target, Eye, HeartHandshake, BarChart3, ArrowRight, ScanFace,
  ShieldCheck, GitCompareArrows, BellRing, Layers, CheckCircle2,
  Cpu, Database, Lock, Users, Sparkles, ChevronRight, UserCheck,
} from 'lucide-react'

const values = [
  { icon: Target, title: 'Mission', desc: 'Help families and communities reunite faster using transparent, human-verified AI matching.' },
  { icon: Eye, title: 'Transparency', desc: 'Similarity scores are labelled as potential matches — never confirmed identities. Families make the final call.' },
  { icon: HeartHandshake, title: 'Community', desc: 'Volunteers extend the reach of search efforts while privacy boundaries stay intact.' },
  { icon: BarChart3, title: 'Continuous Improvement', desc: 'False-match feedback is analysed to improve model evaluation and threshold tuning.' },
]

const pipeline = [
  { icon: ScanFace, title: 'MTCNN Detection', desc: 'Faces are located and aligned in uploaded photographs, with image-quality warnings surfaced to reviewers.' },
  { icon: Layers, title: 'FaceNet Embeddings', desc: 'Each face is converted to a 512-dimensional vector by a pretrained FaceNet model — inference only, no training on user data.' },
  { icon: GitCompareArrows, title: 'Similarity Ranking', desc: 'Cosine similarity ranks every registered person against a found-person photo. Scores above threshold become candidates.' },
  { icon: BellRing, title: 'Verified Release', desc: 'Families approve or reject each candidate. Contact details are released to volunteers only after approval.' },
]

const tech = [
  { icon: Layers, name: 'React + TypeScript' },
  { icon: Cpu, name: 'FastAPI' },
  { icon: Database, name: 'PyTorch' },
  { icon: ScanFace, name: 'MTCNN' },
  { icon: GitCompareArrows, name: 'FaceNet' },
  { icon: Database, name: 'SQLite + Alembic' },
  { icon: Lock, name: 'JWT + OTP Auth' },
]

export function AboutPage() {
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

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-semibold px-3.5 py-1.5 rounded-full">
              <ScanFace size={14} /> About the platform
            </span>
            <h1 className="mt-6 text-4xl md:text-5xl lg:text-[3.4rem] font-bold font-display leading-[1.08] tracking-tight">
              Technology that assists —<br />
              <span className="text-blue-400">people who decide.</span>
            </h1>
            <p className="mt-5 text-slate-300 text-lg max-w-2xl leading-relaxed">
              FaceTrace is an intelligent missing-person identification platform
              built on deep learning. It combines MTCNN face detection, FaceNet
              facial embeddings, and cosine-similarity matching to surface
              potential matches between registered missing persons and photographs
              submitted by volunteers.
            </p>
          </div>

          {/* hero trust row */}
          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-400">
            {['No automatic identification', 'Family approval required', 'Biometric data protected'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-emerald-400" /> {t}
              </span>
            ))}
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-b from-transparent to-slate-50" />
      </section>

      {/* ============ STORY ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-20 items-start">
          <div className="lg:sticky lg:top-28">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">Our approach</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-navy font-display leading-tight">
              Why human verification matters
            </h2>
            <p className="mt-4 text-slate-500 leading-relaxed max-w-md">
              FaceTrace is deliberately designed around a simple principle: the AI
              narrows the search, but a family makes the final decision.
            </p>

            {/* pull quote */}
            <figure className="mt-8 relative pl-6 border-l-2 border-blue-500">
              <blockquote className="text-lg font-display font-semibold text-navy leading-snug">
                "A similarity score is a screening tool, not a verdict."
              </blockquote>
              <figcaption className="mt-2 text-sm text-slate-500">— the core design principle of FaceTrace</figcaption>
            </figure>
          </div>

          <div className="space-y-5 text-slate-600 leading-relaxed">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="shrink-0 h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><UserCheck size={20} /></div>
                <p>
                  An AI similarity score is a screening tool, not a verdict.
                  FaceTrace is deliberately designed around human verification:
                  families review every candidate — with photos and
                  image-quality warnings — and decide whether a match is genuine.
                </p>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="shrink-0 h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><ShieldCheck size={20} /></div>
                <p>
                  This protects against false positives and keeps sensitive
                  biometric data under family control. Nothing is ever
                  auto-confirmed, and personal details are released to volunteers
                  only after explicit family approval.
                </p>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="shrink-0 h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Sparkles size={20} /></div>
                <p>
                  Every false-match report feeds back into threshold tuning and
                  evaluation. The system improves because it is honest about its
                  mistakes — and because people stay in the loop.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ PIPELINE ============ */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">Under the hood</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-navy font-display">How a photo becomes a candidate</h2>
            <p className="mt-3 text-slate-500">A four-stage pipeline turns a volunteer's photograph into a reviewed candidate match.</p>
          </div>

          <div className="mt-12 relative">
            {/* connector line */}
            <div className="hidden lg:block absolute top-7 left-[12%] right-[12%] h-px bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200" />
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {pipeline.map((p, i) => (
                <div key={p.title} className="relative bg-slate-50/60 rounded-2xl border border-slate-200 p-6 hover:bg-white hover:shadow-lg hover:-translate-y-1 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="h-14 w-14 rounded-2xl bg-navy text-white flex items-center justify-center shadow-lg shadow-navy/20">
                      <p.icon size={24} />
                    </div>
                    <span className="text-5xl font-bold text-slate-100 font-display leading-none">{i + 1}</span>
                  </div>
                  <h3 className="mt-5 font-semibold text-navy">{p.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ VALUES ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">What guides us</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold text-navy font-display">Our values</h2>
          <p className="mt-3 text-slate-500">Four principles shape every decision we make in the product.</p>
        </div>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {values.map((v) => (
            <div key={v.title} className="group p-6 rounded-2xl border border-slate-200 bg-white hover:border-blue-200 hover:shadow-lg hover:-translate-y-1 transition-all">
              <div className="p-3 rounded-xl bg-blue-50 text-blue-600 w-fit group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <v.icon size={22} />
              </div>
              <h3 className="mt-4 font-semibold text-navy">{v.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ TECH STACK ============ */}
      <section className="bg-slate-100 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-10 items-center">
            <div>
              <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">Technology stack</p>
              <h2 className="mt-2 text-3xl font-bold text-navy font-display leading-tight">Modern tools, responsible design</h2>
              <p className="mt-3 text-slate-500 leading-relaxed">
                A React + TypeScript frontend talks to a FastAPI backend. Face
                matching runs inference only on pretrained models — user photos
                are never used to train anything.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {tech.map((t) => (
                <span key={t.name} className="inline-flex items-center gap-2 text-sm font-medium text-navy bg-white border border-slate-200 px-4 py-2.5 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all">
                  <t.icon size={16} className="text-blue-600" /> {t.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ CTA ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="relative overflow-hidden bg-navy rounded-3xl p-8 md:p-14 text-white text-center">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="relative">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
              <Users size={26} className="text-blue-300" />
            </div>
            <h2 className="mt-5 text-3xl md:text-4xl font-bold font-display">Interested in joining?</h2>
            <p className="mt-3 text-slate-300 max-w-xl mx-auto">
              Whether you report a missing person or volunteer your time,
              you're part of the search.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link to="/register/family" className="group inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-7 py-3.5 rounded-xl shadow-lg shadow-blue-900/40 transition-all hover:-translate-y-0.5">
                Family Registration <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link to="/register/volunteer" className="inline-flex items-center gap-2 border border-white/25 hover:border-white/60 hover:bg-white/5 text-white font-semibold px-7 py-3.5 rounded-xl transition-colors">
                Volunteer Registration <ChevronRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
