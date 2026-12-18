import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../services/api'
import type { Role } from '../types'

interface AuthUser {
  id: number
  name: string
  email: string
  role: Role
  status: string
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  register: (data: { name: string; email: string; phone?: string; password: string; role: 'family' | 'volunteer'; consent: boolean }) => Promise<void>
  hydrate: (accessToken: string, refreshToken: string) => Promise<AuthUser>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function mapUser(u: { id: number; name: string; email: string; role: string; status: string }): AuthUser {
  return { id: u.id, name: u.name, email: u.email, role: u.role as Role, status: u.status }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('ft_user')
    if (stored) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        localStorage.removeItem('ft_user')
      }
    }
    setLoading(false)
  }, [])

  const persist = useCallback((u: AuthUser | null) => {
    setUser(u)
    if (u) localStorage.setItem('ft_user', JSON.stringify(u))
    else localStorage.removeItem('ft_user')
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('ft_access_token', data.access_token)
    localStorage.setItem('ft_refresh_token', data.refresh_token)
    const me = await api.get('/auth/me')
    const u = mapUser(me.data)
    persist(u)
    return u
  }, [persist])

  const register = useCallback(async (payload: Parameters<AuthContextValue['register']>[0]) => {
    const { data } = await api.post('/auth/register', payload)
    localStorage.setItem('ft_access_token', data.access_token)
    localStorage.setItem('ft_refresh_token', data.refresh_token)
    if (payload.role === 'volunteer') {
      await api.post('/auth/request-otp', { email: payload.email }).catch(() => {})
    }
  }, [])

  const hydrate = useCallback(async (accessToken: string, refreshToken: string): Promise<AuthUser> => {
    localStorage.setItem('ft_access_token', accessToken)
    localStorage.setItem('ft_refresh_token', refreshToken)
    const me = await api.get('/auth/me')
    const u = mapUser(me.data)
    persist(u)
    return u
  }, [persist])

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem('ft_refresh_token')
    try {
      if (refresh) await api.post('/auth/logout', { refresh_token: refresh })
    } catch {
      // best-effort server logout; clear locally regardless
    }
    localStorage.removeItem('ft_access_token')
    localStorage.removeItem('ft_refresh_token')
    persist(null)
  }, [persist])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, hydrate, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export const roleHome: Record<Role, string> = {
  family: '/family',
  volunteer: '/volunteer',
  admin: '/admin',
}
