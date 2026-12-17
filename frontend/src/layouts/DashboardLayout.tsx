import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, ScanFace } from 'lucide-react'
import { NotificationDropdown } from '../components/ui/NotificationDropdown'
import { ProfileDropdown } from '../components/ui/ProfileDropdown'
import type { Role } from '../types'

export interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ size?: number; className?: string }>
}

export function DashboardLayout({
  role,
  navItems,
  title,
}: {
  role: Role
  navItems: NavItem[]
  title: string
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  // Longest-prefix match so nested routes show their own title, not the dashboard's
  const current = navItems
    .filter((i) => location.pathname === i.to || location.pathname.startsWith(i.to + '/'))
    .sort((a, b) => b.to.length - a.to.length)[0]

  const sidebar = (
    <div className="flex flex-col h-full bg-navy text-slate-300">
      <Link to={`/${role}`} className="flex items-center gap-2 px-5 h-16 border-b border-slate-800">
        <ScanFace size={26} className="text-blue-400" />
        <span className="font-display font-bold text-lg text-white">FaceTrace</span>
      </Link>
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === `/${role}`}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="px-5 py-4 border-t border-slate-800 text-xs text-slate-500">
        {title} · v0.1
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">{sidebar}</aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 h-16 flex items-center gap-4 px-4 sm:px-6">
          <button className="lg:hidden p-2 text-slate-600" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <div className="flex-1" />
          <NotificationDropdown />
          <ProfileDropdown role={role} />
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mb-6">
            <h1 className="text-xl sm:text-2xl font-bold text-navy font-display">
              {current?.label ?? title}
            </h1>
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
