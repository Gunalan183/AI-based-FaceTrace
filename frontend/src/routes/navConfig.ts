import {
  LayoutDashboard, User, UserPlus, Users, Images, GitCompareArrows,
  Bell, History, Settings, ShieldCheck, FileImage, Search, BarChart3,
  ScrollText, ClipboardList, UploadCloud, Clock, XCircle,
} from 'lucide-react'
import type { NavItem } from '../layouts/DashboardLayout'

export const familyNav: NavItem[] = [
  { to: '/family', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/family/register-person', label: 'Register Missing Person', icon: UserPlus },
  { to: '/family/missing-persons', label: 'Missing Persons', icon: Users },
  { to: '/family/matches', label: 'Potential Matches', icon: GitCompareArrows },
  { to: '/family/verification', label: 'Match Verification', icon: ShieldCheck },
  { to: '/family/notifications', label: 'Notifications', icon: Bell },
  { to: '/family/history', label: 'Verification History', icon: History },
  { to: '/family/settings', label: 'Account Settings', icon: Settings },
  { to: '/family/profile', label: 'My Profile', icon: User },
]

export const volunteerNav: NavItem[] = [
  { to: '/volunteer', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/volunteer/upload', label: 'Upload Found Person', icon: UploadCloud },
  { to: '/volunteer/reports', label: 'Found Reports', icon: FileImage },
  { to: '/volunteer/matches', label: 'AI Matching Results', icon: GitCompareArrows },
  { to: '/volunteer/match-status', label: 'Match Status', icon: Clock },
  { to: '/volunteer/notifications', label: 'Notifications', icon: Bell },
  { to: '/volunteer/settings', label: 'Account Settings', icon: Settings },
  { to: '/volunteer/profile', label: 'My Profile', icon: User },
]

export const adminNav: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/families', label: 'Family Management', icon: User },
  { to: '/admin/volunteers', label: 'Volunteer Management', icon: ShieldCheck },
  { to: '/admin/missing-persons', label: 'Missing Persons', icon: Images },
  { to: '/admin/found-reports', label: 'Found Reports', icon: FileImage },
  { to: '/admin/matches', label: 'AI Match Monitoring', icon: Search },
  { to: '/admin/false-matches', label: 'False Match History', icon: XCircle },
  { to: '/admin/feedback', label: 'Feedback Analysis', icon: BarChart3 },
  { to: '/admin/analytics', label: 'Analytics & Reports', icon: ClipboardList },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'System Settings', icon: Settings },
  { to: '/admin/logs', label: 'Activity Logs', icon: ScrollText },
]
