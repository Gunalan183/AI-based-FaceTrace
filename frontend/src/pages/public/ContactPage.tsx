import { useState } from 'react'
import { Mail, MapPin, Phone, Send, Loader2 } from 'lucide-react'
import { api } from '../../services/api'
import { errMsg } from '../../utils/errors'
import { useToast } from '../../components/ui/Toaster'

export function ContactPage() {
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
      <h1 className="text-4xl font-bold text-navy font-display">Contact Us</h1>
      <p className="mt-3 text-slate-600">Questions about FaceTrace, volunteering, or reporting a missing person?</p>

      <div className="mt-10 grid md:grid-cols-3 gap-6">
        <div className="space-y-6">
          {[
            { icon: Mail, label: 'Email', value: 'support@facetrace.app' },
            { icon: Phone, label: 'Phone', value: '+1 (555) 010-0000' },
            { icon: MapPin, label: 'Office', value: 'Portland, OR — by appointment' },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4 shadow-sm">
              <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600"><c.icon size={20} /></div>
              <div>
                <p className="text-xs text-slate-500">{c.label}</p>
                <p className="text-sm font-medium text-navy mt-0.5">{c.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          {sent ? (
            <div className="py-16 text-center">
              <Send className="mx-auto text-green-600" size={40} />
              <h3 className="mt-4 text-lg font-semibold text-navy">Message sent</h3>
              <p className="mt-1 text-sm text-slate-500">We'll get back to you as soon as possible.</p>
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault()
                setBusy(true); setError(null)
                const fd = new FormData(e.currentTarget)
                try {
                  await api.post('/contact', {
                    name: fd.get('name'), email: fd.get('email'),
                    subject: fd.get('subject'), message: fd.get('message'),
                  })
                  setSent(true)
                  toast('Message sent — we\'ll be in touch.', 'success')
                } catch (err) {
                  setError(errMsg(err, 'Failed to send — please try again later.'))
                } finally {
                  setBusy(false)
                }
              }}
            >
              {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-navy mb-1">Name</label>
                  <input name="name" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy mb-1">Email</label>
                  <input name="email" type="email" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-navy mb-1">Subject</label>
                <input name="subject" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-navy mb-1">Message</label>
                <textarea name="message" required rows={5} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-lg">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} {busy ? 'Sending…' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
