import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'

interface ApiNotification {
  id: number
  title: string
  message: string
  type: string
  read: boolean
  created_at: string
}

export function NotificationDropdown() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<ApiNotification[]>([])
  const ref = useRef<HTMLDivElement>(null)

  const load = useCallback(() => {
    if (!user) return
    api.get<ApiNotification[]>('/notifications')
      .then((r) => setItems(r.data))
      .catch(() => undefined)
  }, [user])

  useEffect(load, [load])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const unread = items.filter((n) => !n.read).length

  const markRead = async (n: ApiNotification) => {
    if (n.read) return
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    try {
      await api.post(`/notifications/${n.id}/read`)
    } catch {
      load()
    }
  }

  const markAll = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, read: true })))
    try {
      await api.post('/notifications/read-all')
    } catch {
      load()
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { setOpen(!open); if (!open) load() }}
        className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100"
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-red-500 text-[10px] text-white flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-slate-200 z-40">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="font-semibold text-sm text-navy">Notifications</span>
            {unread > 0 && (
              <button onClick={markAll} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <p className="px-4 py-6 text-sm text-slate-400 text-center">No notifications</p>
            )}
            {items.map((n) => (
              <button
                key={n.id}
                onClick={() => markRead(n)}
                className={`w-full text-left px-4 py-3 border-b border-slate-50 ${n.read ? '' : 'bg-blue-50/50'}`}
              >
                <p className="text-sm font-medium text-navy">{n.title}</p>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                <p className="text-xs text-slate-400 mt-1">{n.created_at.slice(0, 16).replace('T', ' ')}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
