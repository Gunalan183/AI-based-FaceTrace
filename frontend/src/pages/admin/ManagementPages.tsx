import { useCallback, useEffect, useState } from 'react'
import {
  Users, CheckCircle2, ShieldCheck, UserX, Trash2, UserPlus, Mail,
} from 'lucide-react'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { SearchBar } from '../../components/ui/SearchBar'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { ConfirmationModal } from '../../components/ui/ConfirmationModal'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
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

function UserTable({ role, title, description, onChanged }: {
  role?: Role
  title: string
  description?: string
  onChanged?: () => void
}) {
  const { user: me } = useAuth()
  const toast = useToast()
  const { rows, loading, reload } = useUserRows(role)
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState<{ user: ApiUser; action: 'approve' | 'suspend' | 'reactivate' | 'delete' } | null>(null)
  const [busy, setBusy] = useState(false)

  const filtered = rows.filter((u) =>
    [u.name, u.email, u.phone ?? ''].join(' ').toLowerCase().includes(query.toLowerCase()),
  )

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

  const columns: Column<ApiUser>[] = [
    { key: 'name', header: 'Name', render: (r) => (
      <span>{r.name}{r.deletion_requested && <span className="ml-2 text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">deletion requested</span>}</span>
    ) },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone', render: (r) => r.phone ?? '—' },
    { key: 'role', header: 'Role', render: (r) => <span className="capitalize">{r.role}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'created_at', header: 'Joined', render: (r) => r.created_at.slice(0, 10) },
    {
      key: 'actions', header: '', render: (r) => (
        <div className="flex gap-3">
          {r.status === 'Pending' && (
            <button onClick={() => setPending({ user: r, action: 'approve' })} className="text-xs text-green-600 hover:underline inline-flex items-center gap-1">
              <CheckCircle2 size={13} /> Approve
            </button>
          )}
          {r.status === 'Active' && r.id !== me?.id && (
            <button onClick={() => setPending({ user: r, action: 'suspend' })} className="text-xs text-amber-600 hover:underline inline-flex items-center gap-1">
              <UserX size={13} /> Suspend
            </button>
          )}
          {r.status === 'Suspended' && (
            <button onClick={() => setPending({ user: r, action: 'reactivate' })} className="text-xs text-green-600 hover:underline inline-flex items-center gap-1">
              <ShieldCheck size={13} /> Reactivate
            </button>
          )}
          {r.id !== me?.id && (
            <button onClick={() => setPending({ user: r, action: 'delete' })} className="text-xs text-red-600 hover:underline inline-flex items-center gap-1">
              <Trash2 size={13} /> Delete
            </button>
          )}
        </div>
      ),
    },
  ]

  const actionLabel = pending?.action === 'approve' ? 'Approve' : pending?.action === 'suspend' ? 'Suspend' : pending?.action === 'reactivate' ? 'Reactivate' : 'Delete'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-navy">{title}</h3>
          {description && <p className="text-sm text-slate-500">{description}</p>}
        </div>
        <div className="w-64"><SearchBar value={query} onChange={setQuery} placeholder="Search users…" /></div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={filtered} emptyTitle="No users found" />}
      </div>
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
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <DashboardCard title="Total Users" value={loading ? '…' : rows.length} icon={Users} tone="primary" />
        <DashboardCard title="Active" value={loading ? '…' : active} icon={CheckCircle2} tone="green" />
        <DashboardCard title="Pending" value={loading ? '…' : pending} icon={UserX} tone="amber" />
      </div>
      <UserTable title="All Users" description="Manage accounts across all roles." />
    </div>
  )
}

export function FamilyManagementPage() {
  return <UserTable role="family" title="Family Accounts" description="Review and manage family member accounts." />
}

export function VolunteerManagementPage() {
  const { rows, reload } = useUserRows('volunteer')
  const toast = useToast()
  const [invite, setInvite] = useState({ name: '', email: '' })
  const [inviting, setInviting] = useState(false)
  const pending = rows.filter((u) => u.status === 'Pending').length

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
    <div className="space-y-6">
      {pending > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          {pending} volunteer account(s) awaiting authorisation.
        </div>
      )}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><UserPlus size={17} /> Invite Volunteer</h3>
        <p className="text-xs text-slate-500 mb-4">Creates a pending volunteer account and emails an OTP. Authorise them below to activate.</p>
        <div className="grid sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-navy mb-1">Full name</label>
            <input value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-navy mb-1">Email</label>
            <input type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <button
            onClick={sendInvite}
            disabled={inviting || !invite.name.trim() || !invite.email.includes('@')}
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg"
          >
            <Mail size={15} /> {inviting ? 'Sending…' : 'Send Invite'}
          </button>
        </div>
      </div>
      <UserTable role="volunteer" title="Volunteer Accounts" description="Verify and authorise volunteers before they can submit reports." onChanged={reload} />
    </div>
  )
}
