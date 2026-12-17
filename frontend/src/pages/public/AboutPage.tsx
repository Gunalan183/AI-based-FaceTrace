import { Link } from 'react-router-dom'
import { Target, Eye, HeartHandshake, BarChart3 } from 'lucide-react'

const values = [
  { icon: Target, title: 'Mission', desc: 'Help families and communities reunite faster using transparent, human-verified AI matching.' },
  { icon: Eye, title: 'Transparency', desc: 'Similarity scores are labelled as potential matches — never confirmed identities. Families make the final call.' },
  { icon: HeartHandshake, title: 'Community', desc: 'Authorised volunteers extend the reach of search efforts while respecting privacy boundaries.' },
  { icon: BarChart3, title: 'Continuous Improvement', desc: 'False-match feedback is analysed to improve model evaluation and threshold tuning.' },
]

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
      <h1 className="text-4xl font-bold text-navy font-display">About FaceTrace</h1>
      <p className="mt-4 text-slate-600 leading-relaxed">
        FaceTrace is an intelligent missing-person identification platform built on deep learning.
        It combines MTCNN face detection, FaceNet facial embeddings, and cosine-similarity matching
        to help surface potential matches between registered missing persons and photographs of
        found individuals submitted by authorised volunteers.
      </p>
      <p className="mt-4 text-slate-600 leading-relaxed">
        The system is deliberately designed around human verification: an AI similarity score is a
        screening tool, not a verdict. Families review every candidate — with photos and image-quality
        warnings — and decide whether a match is genuine. This protects against false positives and
        keeps sensitive biometric data under family control.
      </p>

      <div className="mt-12 grid sm:grid-cols-2 gap-6">
        {values.map((v) => (
          <div key={v.title} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="p-3 rounded-lg bg-blue-50 text-blue-600 w-fit"><v.icon size={22} /></div>
            <h3 className="mt-4 font-semibold text-navy">{v.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{v.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 bg-slate-100 rounded-xl p-6 text-center">
        <p className="text-slate-600">Interested in joining?</p>
        <div className="mt-4 flex justify-center gap-4">
          <Link to="/register/family" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-lg text-sm">Family Registration</Link>
          <Link to="/register/volunteer" className="border border-slate-300 bg-white hover:bg-slate-50 text-navy font-semibold px-5 py-2.5 rounded-lg text-sm">Volunteer Registration</Link>
        </div>
      </div>
    </div>
  )
}
