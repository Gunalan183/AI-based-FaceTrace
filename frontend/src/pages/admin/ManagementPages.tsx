import { useCallback, useEffect, useState } from 'react'
import {
  Users, CheckCircle2, ShieldCheck, UserX, Trash2, UserPlus, Mail,
  Search, Loader2, AlertCircle, Filter, ChevronDown,
  UserCircle, Calendar, Crown, Shield, Sparkles,
} from 'lucide-react'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ConfirmationModal } from '../../components/ui/ConfirmationModal'
import { api } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../components/ui/Toaster'
import type { Role, User } from '../../types'
import { errMsg } from '../../utils/errors'

interface ApiUser {
  id: number
  name: string
  email: string
  phone: string | null
  role: Role
  status: User['status']
  deletion_requested: boolean
  created_at: string
}

function useUserRows(role?: Role) {
  const [rows, setRows] = useState<ApiUser[]>([])
  const [loading, setLoading] = useState(true)
  const load = useCallback(() => {
    setLoading(true)
    api.get<ApiUser[]>('/admin/users', { params: { role, limit: 200 } })
      .then((r) => setRows(r.data))
      .catch(() => undefined)
      .finally(() => setLoading(false))
  }, [role])
  useEffect(load, [load])
  return { rows, loading, reload: load }
}

function UserTable({ role, title, description, onChanged, gradientHeader = false }: {
  role?: Role
  title: string
  description?: string
  onChanged?: () => void
  gradientHeader?: boolean
}) {
  const { user: me } = useAuth()
  const toast = useToast()
  const { rows, loading, reload } = useUserRows(role)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Pending' | 'Suspended'>('all')
  const [pending, setPending] = useState<{ user: ApiUser; action: 'approve' | 'suspend' | 'reactivate' | 'delete' } | null>(null)
  const [busy, setBusy] = useState(false)

  const filtered = rows.filter((u) => {
    const matchesQuery = [u.name, u.email, u.phone ?? ''].join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter
    return matchesQuery && matchesStatus
  })

  const getAvatarColors = (name: string) => {
    const colors = [
      { bg: 'bg-blue-100', text: 'text-blue-700' },
      { bg: 'bg-emerald-100', text: 'text-emerald-700' },
      { bg: 'bg-violet-100', text: 'text-violet-700' },
      { bg: 'bg-amber-100', text: 'text-amber-700' },
      { bg: 'bg-rose-100', text: 'text-rose-700' },
      { bg: 'bg-cyan-100', text: 'text-cyan-700' },
    ]
    const index = name.charCodeAt(0) % colors.length
    return colors[index]
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const getRoleIcon = (r: Role) => {
    switch (r) {
      case 'admin': return <Crown size={14} />
      case 'family': return <UserCircle size={14} />
      case 'volunteer': return <Shield size={14} />
      default: return <Users size={14} />
    }
  }

  const getRoleColor = (r: Role) => {
    switch (r) {
      case 'admin': return 'bg-amber-50 text-amber-700 border-amber-200'
      case 'family': return 'bg-blue-50 text-blue-700 border-blue-200'
      case 'volunteer': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
      default: return 'bg-slate-50 text-slate-700 border-slate-200'
    }
  }

  const runAction = async () => {
    if (!pending) return
    setBusy(true)
    try {
      if (pending.action === 'delete') {
        await api.delete(`/admin/users/${pending.user.id}`)
        toast(`Deleted ${pending.user.email}`, 'success')
      } else {
        const status = pending.action === 'suspend' ? 'Suspended' : 'Active'
        await api.patch(`/admin/users/${pending.user.id}/status`, null, { params: { status } })
        toast(`${pending.user.name} → ${status}`, 'success')
      }
      setPending(null)
      reload()
      onChanged?.()
    } catch (e) {
      toast(errMsg(e, 'Action failed'), 'error')
      setPending(null)
    } finally {
      setBusy(false)
    }
  }

  const actionLabel = pending?.action === 'approve' ? 'Approve' : pending?.action === 'suspend' ? 'Suspend' : pending?.action === 'reactivate' ? 'Reactivate' : 'Delete'

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'Active', label: 'Active' },
    { value: 'Pending', label: 'Pending' },
    { value: 'Suspended', label: 'Suspended' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      {gradientHeader ? (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-blue-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
                <Sparkles size={11} /> User Management
              </span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl">{title}</h2>
            {description && <p className="text-slate-300 text-sm mt-2 max-w-2xl">{description}</p>}
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-up">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide">
                <Sparkles size={10} /> User Management
              </span>
            </div>
            <h2 className="font-display font-bold text-xl text-navy">{title}</h2>
            {description && <p className="text-sm text-slate-500 mt-0.5">{description}</p>}
          </div>
        </div>
      )}

      {/* Filters and search */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            {/* Status filter */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="appearance-none pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer hover:border-slate-300 transition-colors"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Search */}
            <div className="relative flex-1 min-w-[200px] lg:min-w-[300px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, email, or phone…"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Results count */}
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-navy">{filtered.length}</span> user{filtered.length !== 1 ? 's' : ''} found
          </div>
        </div>
      </div>

      {/* Users table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '100ms' }}>
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-3">
            <div className="h-4 bg-slate-200 rounded w-24 animate-pulse" />
          </div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-slate-100 animate-pulse" />
                <div className="flex-1">
                  <div className="h-4 bg-slate-100 rounded w-32 mb-2 animate-pulse" />
                  <div className="h-3 bg-slate-50 rounded w-48 animate-pulse" />
                </div>
                <div className="h-8 bg-slate-100 rounded-lg w-20 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-20 text-center animate-fade-up">
          <div className="inline-flex p-5 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100 text-slate-300 mb-5">
            <Users size={40} />
          </div>
          <p className="font-display font-semibold text-lg text-navy">No users found</p>
          <p className="text-sm text-slate-500 mt-2">{query ? 'Try adjusting your search or filters.' : 'No users in this category yet.'}</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '100ms' }}>
          {/* Table header */}
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-3">
            <div className="grid grid-cols-12 gap-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              <div className="col-span-5 sm:col-span-4">User</div>
              <div className="col-span-3 sm:col-span-2 hidden sm:block">Status</div>
              <div className="col-span-4 sm:col-span-3 hidden sm:block">Joined</div>
              <div className="col-span-7 sm:col-span-3 text-right">Actions</div>
            </div>
          </div>

          {/* Table rows */}
          <div className="divide-y divide-slate-100">
            {filtered.map((u, i) => {
              const avatarColors = getAvatarColors(u.name)
              return (
                <div
                  key={u.id}
                  className="group px-6 py-4 hover:bg-slate-50/50 transition-colors relative"
                  style={{ animationDelay: `${(i * 30) + 100}ms` }}
                >
                  <div className="grid grid-cols-12 gap-4 items-center">
                    {/* User info */}
                    <div className="col-span-5 sm:col-span-4">
                      <div className="flex items-center gap-3">
                        <div className={`h-11 w-11 rounded-xl ${avatarColors.bg} ${avatarColors.text} flex items-center justify-center font-semibold text-sm shrink-0 shadow-sm`}>
                          {getInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-navy truncate">{u.name}</p>
                            {u.deletion_requested && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                                <AlertCircle size={9} /> Deletion requested
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getRoleColor(u.role)}`}>
                              {getRoleIcon(u.role)}
                              {u.role}
                            </span>
                            <p className="text-xs text-slate-500 truncate">{u.email}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Status (desktop) */}
                    <div className="col-span-3 sm:col-span-2 hidden sm:block">
                      <StatusBadge status={u.status} />
                    </div>

                    {/* Joined date (desktop) */}
                    <div className="col-span-4 sm:col-span-3 hidden sm:block">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar size={12} className="shrink-0" />
                        {new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="col-span-7 sm:col-span-3 flex items-center justify-end gap-2">
                      {/* Quick actions */}
                      {u.status === 'Pending' && (
                        <button
                          onClick={() => setPending({ user: u, action: 'approve' })}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-2 rounded-lg transition-all hover:scale-105 active:scale-95"
                        >
                          <CheckCircle2 size={13} /> Approve
                        </button>
                      )}
                      {u.status === 'Active' && u.id !== me?.id && (
                        <button
                          onClick={() => setPending({ user: u, action: 'suspend' })}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-2 rounded-lg transition-all hover:scale-105 active:scale-95"
                        >
                          <UserX size={13} /> Suspend
                        </button>
                      )}
                      {u.status === 'Suspended' && (
                        <button
                          onClick={() => setPending({ user: u, action: 'reactivate' })}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-2 rounded-lg transition-all hover:scale-105 active:scale-95"
                        >
                          <ShieldCheck size={13} /> Reactivate
                        </button>
                      )}
                      {u.id !== me?.id && (
                        <button
                          onClick={() => setPending({ user: u, action: 'delete' })}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-2 rounded-lg transition-all hover:scale-105 active:scale-95"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mobile additional info */}
                  <div className="sm:hidden mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1">Status</p>
                      <StatusBadge status={u.status} />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1">Joined</p>
                      <p className="text-xs text-slate-600">{new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <ConfirmationModal
        open={!!pending}
        title={`${actionLabel} ${pending?.user.name}?`}
        message={
          pending?.action === 'delete'
            ? `This permanently deletes ${pending.user.email} and their photos/embeddings. Refused if they have match history — suspend instead.`
            : `This will set ${pending?.user.name}'s status to ${pending?.action === 'suspend' ? 'Suspended' : 'Active'}. The action is recorded in the activity log.`
        }
        confirmLabel={busy ? 'Working…' : 'Confirm'}
        danger={pending?.action === 'suspend' || pending?.action === 'delete'}
        onConfirm={runAction}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}

export function UserManagementPage() {
  const { rows, loading } = useUserRows()
  const active = rows.filter((u) => u.status === 'Active').length
  const pending = rows.filter((u) => u.status === 'Pending').length
  const suspended = rows.filter((u) => u.status === 'Suspended').length
  const adminCount = rows.filter((u) => u.role === 'admin').length
  const familyCount = rows.filter((u) => u.role === 'family').length
  const volunteerCount = rows.filter((u) => u.role === 'volunteer').length

  const statCards = [
    { label: 'Total Users', value: loading ? '—' : rows.length, icon: Users, chip: 'bg-blue-50 text-blue-600', gradient: 'from-blue-500 to-blue-600' },
    { label: 'Active', value: loading ? '—' : active, icon: CheckCircle2, chip: 'bg-emerald-50 text-emerald-600', gradient: 'from-emerald-500 to-emerald-600' },
    { label: 'Pending', value: loading ? '—' : pending, icon: UserX, chip: 'bg-amber-50 text-amber-600', gradient: 'from-amber-500 to-amber-600' },
    { label: 'Suspended', value: loading ? '—' : suspended, icon: ShieldCheck, chip: 'bg-slate-50 text-slate-600', gradient: 'from-slate-500 to-slate-600' },
  ]

  const roleCards = [
    { label: 'Admins', value: loading ? '—' : adminCount, icon: Crown, chip: 'bg-amber-50 text-amber-600', gradient: 'from-amber-500 to-orange-500' },
    { label: 'Families', value: loading ? '—' : familyCount, icon: UserCircle, chip: 'bg-blue-50 text-blue-600', gradient: 'from-blue-500 to-indigo-500' },
    { label: 'Volunteers', value: loading ? '—' : volunteerCount, icon: Shield, chip: 'bg-emerald-50 text-emerald-600', gradient: 'from-emerald-500 to-teal-500' },
  ]

  return (
    <div className="space-y-8">
      {/* Compact header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-blue-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <Sparkles size={11} /> User Management
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">All Users</h2>
          <p className="text-slate-300 text-sm mt-2 max-w-2xl">Manage accounts across all roles and statuses.</p>
        </div>
      </div>

      {/* Enhanced stats cards with gradient background */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <div
            key={s.label}
            className="group relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white rounded-2xl border border-slate-700 shadow-lg p-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-fade-up"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-20 group-hover:opacity-30 transition-opacity duration-300`} />
            <div className="relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide">{s.label}</p>
                  <p className="font-display font-bold text-3xl text-white mt-2">{s.value}</p>
                </div>
                <span className={`p-2.5 rounded-xl bg-white/10 text-white transition-transform group-hover:scale-110 group-hover:rotate-3 duration-300`}>
                  <s.icon size={20} />
                </span>
              </div>
              <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${s.gradient} rounded-full transition-all duration-500`}
                  style={{ width: loading ? '0%' : `${Math.min((Number(s.value) / Math.max(rows.length, 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Role breakdown cards */}
      <div className="grid grid-cols-3 gap-4">
        {roleCards.map((s, i) => (
          <div
            key={s.label}
            className="group relative overflow-hidden bg-gradient-to-br from-slate-50 to-white rounded-2xl border border-slate-200 shadow-sm p-4 hover:shadow-md hover:border-slate-300 transition-all duration-300 animate-fade-up"
            style={{ animationDelay: `${200 + (i * 50)}ms` }}
          >
            <div className="relative flex items-center gap-3">
              <span className={`p-2 rounded-lg ${s.chip} transition-transform group-hover:scale-110 duration-300`}>
                <s.icon size={16} />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{s.label}</p>
                <p className="font-display font-bold text-xl text-navy">{s.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <UserTable title="" description="" />
    </div>
  )
}

export function FamilyManagementPage() {
  return <UserTable role="family" title="Family Accounts" description="Review and manage family member accounts." gradientHeader />
}

export function VolunteerManagementPage() {
  const { rows, reload } = useUserRows('volunteer')
  const toast = useToast()
  const [invite, setInvite] = useState({ name: '', email: '' })
  const [inviting, setInviting] = useState(false)
  const pending = rows.filter((u) => u.status === 'Pending').length
  const active = rows.filter((u) => u.status === 'Active').length

  const sendInvite = async () => {
    setInviting(true)
    try {
      await api.post('/admin/users/invite', invite)
      toast(`Invitation sent to ${invite.email}`, 'success')
      setInvite({ name: '', email: '' })
      reload()
    } catch (e) {
      toast(errMsg(e, 'Invite failed'), 'error')
    } finally {
      setInviting(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-blue-200 text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <Sparkles size={11} /> User Management
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">Volunteer Accounts</h2>
          <p className="text-slate-300 text-sm mt-2 max-w-2xl">Verify and authorise volunteers before they can submit reports.</p>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-2xl border border-emerald-200 p-5 animate-fade-up">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-emerald-500 text-white">
              <CheckCircle2 size={20} />
            </span>
            <div>
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Active Volunteers</p>
              <p className="font-display font-bold text-2xl text-emerald-900">{active}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-2xl border border-amber-200 p-5 animate-fade-up" style={{ animationDelay: '50ms' }}>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-amber-500 text-white">
              <UserX size={20} />
            </span>
            <div>
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Pending Approval</p>
              <p className="font-display font-bold text-2xl text-amber-900">{pending}</p>
            </div>
          </div>
        </div>
      </div>

      {pending > 0 && (
        <div className="flex items-start gap-3 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-800 animate-fade-up" style={{ animationDelay: '80ms' }}>
          <span className="p-1.5 rounded-lg bg-amber-100 text-amber-600 shrink-0 mt-0.5">
            <AlertCircle size={16} />
          </span>
          <p><strong>{pending} volunteer account(s)</strong> awaiting authorisation. Review and approve them below.</p>
        </div>
      )}

      {/* Invite card with enhanced design */}
      <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full -translate-y-1/2 translate-x-1/2 opacity-50" />
        <div className="relative">
          <div className="flex items-center gap-4 mb-6">
            <span className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
              <UserPlus size={24} />
            </span>
            <div>
              <h3 className="font-display font-bold text-xl text-navy">Invite New Volunteer</h3>
              <p className="text-sm text-slate-500 mt-1">Creates a pending volunteer account and emails an OTP. Authorise them below to activate.</p>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">Full name</label>
              <input
                value={invite.name}
                onChange={(e) => setInvite({ ...invite, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all hover:border-slate-300"
                placeholder="Volunteer name"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">Email</label>
              <input
                type="email"
                value={invite.email}
                onChange={(e) => setInvite({ ...invite, email: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all hover:border-slate-300"
                placeholder="volunteer@example.com"
              />
            </div>
            <button
              onClick={sendInvite}
              disabled={inviting || !invite.name.trim() || !invite.email.includes('@')}
              className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold px-6 py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
            >
              {inviting ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
              {inviting ? 'Sending…' : 'Send Invite'}
            </button>
          </div>
        </div>
      </div>

      <UserTable role="volunteer" title="" description="" onChanged={reload} />
    </div>
  )
}
