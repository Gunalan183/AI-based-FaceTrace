import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, X, ScanFace, ArrowRight } from 'lucide-react'

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/contact', label: 'Contact' },
]

export function PublicLayout() {
  const [open, setOpen] = useState(false)
  const [top, setTop] = useState(true)
  const location = useLocation()

  useEffect(() => setOpen(false), [location.pathname])

  useEffect(() => {
    const onScroll = () => setTop(window.scrollY < 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [location.pathname])

  // On the hero at page top, blend the navbar into the dark hero
  const onHero = location.pathname === '/' && top && !open

  // Auth pages render their own full-screen layout — hide site chrome
  const isAuthPage =
    location.pathname === '/login' ||
    location.pathname === '/forgot-password' ||
    location.pathname === '/otp-verification' ||
    location.pathname.startsWith('/register')

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {!isAuthPage && (
      <header className="sticky top-4 z-40 px-4 sm:px-6">
        <div className={`max-w-5xl mx-auto h-16 flex items-center justify-between gap-4 rounded-2xl border px-4 sm:px-5 backdrop-blur-md transition-colors duration-300 ${
          onHero
            ? 'border-white/15 bg-navy/70 shadow-lg shadow-black/20'
            : 'border-slate-200/80 bg-white/85 shadow-lg shadow-slate-900/5'
        }`}>
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-md shadow-blue-600/40 group-hover:scale-105 transition-transform">
              <ScanFace className="text-white" size={20} />
            </span>
            <span className={`font-display font-bold text-lg tracking-tight transition-colors ${onHero ? 'text-white' : 'text-navy'}`}>
              Face<span className="text-blue-400">Trace</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className={`hidden md:flex items-center gap-1 rounded-full p-1 transition-colors ${onHero ? 'bg-white/10' : 'bg-slate-100/70'}`}>
            {navLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  `relative px-3.5 py-1.5 text-sm font-medium rounded-full transition-colors ${
                    isActive
                      ? onHero ? 'bg-white/20 text-white' : 'bg-white text-blue-600 shadow-sm'
                      : onHero ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-navy'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-2.5">
            <Link
              to="/login"
              className={`text-sm font-semibold px-3.5 py-2 rounded-xl transition-colors ${
                onHero ? 'text-slate-200 hover:text-white hover:bg-white/10' : 'text-slate-700 hover:text-navy hover:bg-slate-100'
              }`}
            >
              Log in
            </Link>
            <Link
              to="/register/family"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl shadow-md shadow-blue-600/25 transition-all hover:-translate-y-0.5"
            >
              Register
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            className={`md:hidden p-2.5 rounded-xl transition-colors ${onHero ? 'text-slate-200 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100'}`}
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden absolute inset-x-4 top-[calc(100%+0.5rem)] rounded-2xl border border-slate-200 bg-white/95 backdrop-blur shadow-xl px-4 py-4 space-y-1">
            {navLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  `block px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    isActive ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <div className="pt-3 mt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/login"
                className="block text-center text-sm font-semibold text-slate-700 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50"
              >
                Log in
              </Link>
              <Link
                to="/register/family"
                className="block text-center text-sm font-semibold bg-blue-600 text-white px-4 py-3 rounded-xl"
              >
                Register
              </Link>
            </div>
          </div>
        )}
      </header>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      {!isAuthPage && (
      <footer className="bg-navy text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2.5 font-display font-bold text-lg text-white mb-3">
              <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
                <ScanFace size={18} className="text-white" />
              </span>
              Face<span className="text-blue-400">Trace</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              AI-assisted missing person identification with family-controlled verification.
            </p>
          </div>
          <div>
            <p className="font-semibold text-white mb-3">Platform</p>
            <ul className="space-y-2.5">
              <li><Link to="/how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white mb-3">Roles</p>
            <ul className="space-y-2.5">
              <li><Link to="/register/family" className="hover:text-white transition-colors">Family</Link></li>
              <li><Link to="/register/volunteer" className="hover:text-white transition-colors">Volunteer</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Sign in</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white mb-3">Legal</p>
            <ul className="space-y-2.5">
              <li><span className="hover:text-white cursor-pointer transition-colors">Privacy Policy</span></li>
              <li><span className="hover:text-white cursor-pointer transition-colors">Terms of Service</span></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">
          © 2026 FaceTrace. For authorised use only.
        </div>
      </footer>
      )}
    </div>
  )
}
