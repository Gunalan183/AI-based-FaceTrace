import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, User as UserIcon, Settings, LogOut } from 'lucide-react'
import { useAuth, roleHome } from '../../contexts/AuthContext'
import type { Role } from '../../types'

export function ProfileDropdown({ role }: { role?: Role }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const displayRole = role ?? user?.role ?? 'family'
  const name = user?.name ?? 'User'
  const email = user?.email ?? ''

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const initials = name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100"
      >
        <span className="h-8 w-8 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center">
          {initials}
        </span>
        <span className="hidden sm:block text-sm font-medium text-navy">{name}</span>
        <ChevronDown size={16} className="text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 z-40 py-1">
          <div className="px-4 py-2 border-b border-slate-100">
            <p className="text-sm font-medium text-navy truncate">{name}</p>
            <p className="text-xs text-slate-500 truncate">{email}</p>
            <p className="text-xs text-slate-400 capitalize">{displayRole}</p>
          </div>
          <button
            onClick={() => {
              setOpen(false)
              navigate(displayRole === 'admin' ? '/admin/settings' : `${roleHome[displayRole]}/profile`)
            }}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <UserIcon size={15} /> Profile
          </button>
          <button
            onClick={() => { setOpen(false); navigate(`${roleHome[displayRole]}/settings`) }}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <Settings size={15} /> Settings
          </button>
          <button
            onClick={async () => {
              setOpen(false)
              await logout()
              navigate('/')
            }}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            <LogOut size={15} /> Log out
          </button>
        </div>
      )}
    </div>
  )
}
