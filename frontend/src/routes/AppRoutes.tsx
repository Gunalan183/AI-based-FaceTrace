import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { PublicLayout } from '../layouts/PublicLayout'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { RequireAuth } from '../components/ProtectedRoute'
import { familyNav, volunteerNav, adminNav } from './navConfig'

import { LandingPage, AboutPage, HowItWorksPage, ContactPage } from '../pages/public/PublicPages'
import { LoginPage, RegisterPage, ForgotPasswordPage, OTPVerificationPage } from '../pages/public/AuthPages'

import { FamilyDashboard } from '../pages/family/FamilyDashboard'
import {
  FamilyProfilePage, RegisterMissingPersonPage, MissingPersonRecordsPage,
  MissingPersonDetailsPage,
} from '../pages/family/PersonPages'
import {
  PotentialMatchesPage, MatchVerificationPage, FamilyNotificationsPage,
  VerificationHistoryPage, FamilyAccountSettingsPage,
} from '../pages/family/MatchPages'

import {
  VolunteerDashboard, VolunteerProfilePage, UploadFoundPersonPage,
  FoundPersonReportsPage, AIMatchingResultsPage, MatchStatusPage,
  VolunteerNotificationsPage, VolunteerAccountSettingsPage,
} from '../pages/volunteer/VolunteerPages'

import { AdminDashboard } from '../pages/admin/AdminDashboard'
import { UserManagementPage, FamilyManagementPage, VolunteerManagementPage } from '../pages/admin/ManagementPages'
import {
  MissingPersonManagementPage, AdminFoundReportsPage, AIMatchMonitoringPage,
  FalseMatchHistoryPage, FeedbackAnalysisPage,
} from '../pages/admin/MonitoringPages'
import {
  AnalyticsReportsPage, NotificationsManagementPage, SystemSettingsPage, ActivityLogsPage,
} from '../pages/admin/SystemPages'

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register/:role" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/otp-verification" element={<OTPVerificationPage />} />
        </Route>

        <Route element={<RequireAuth role="family"><DashboardLayout role="family" navItems={familyNav} title="Family Portal" /></RequireAuth>}>
          <Route path="/family" element={<FamilyDashboard />} />
          <Route path="/family/profile" element={<FamilyProfilePage />} />
          <Route path="/family/register-person" element={<RegisterMissingPersonPage />} />
          <Route path="/family/missing-persons" element={<MissingPersonRecordsPage />} />
          <Route path="/family/missing-persons/:id" element={<MissingPersonDetailsPage />} />
          <Route path="/family/matches" element={<PotentialMatchesPage />} />
          <Route path="/family/verification" element={<MatchVerificationPage />} />
          <Route path="/family/notifications" element={<FamilyNotificationsPage />} />
          <Route path="/family/history" element={<VerificationHistoryPage />} />
          <Route path="/family/settings" element={<FamilyAccountSettingsPage />} />
        </Route>

        <Route element={<RequireAuth role="volunteer"><DashboardLayout role="volunteer" navItems={volunteerNav} title="Volunteer Portal" /></RequireAuth>}>
          <Route path="/volunteer" element={<VolunteerDashboard />} />
          <Route path="/volunteer/profile" element={<VolunteerProfilePage />} />
          <Route path="/volunteer/upload" element={<UploadFoundPersonPage />} />
          <Route path="/volunteer/reports" element={<FoundPersonReportsPage />} />
          <Route path="/volunteer/matches" element={<AIMatchingResultsPage />} />
          <Route path="/volunteer/match-status" element={<MatchStatusPage />} />
          <Route path="/volunteer/notifications" element={<VolunteerNotificationsPage />} />
          <Route path="/volunteer/settings" element={<VolunteerAccountSettingsPage />} />
        </Route>

        <Route element={<RequireAuth role="admin"><DashboardLayout role="admin" navItems={adminNav} title="Admin Console" /></RequireAuth>}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<UserManagementPage />} />
          <Route path="/admin/families" element={<FamilyManagementPage />} />
          <Route path="/admin/volunteers" element={<VolunteerManagementPage />} />
          <Route path="/admin/missing-persons" element={<MissingPersonManagementPage />} />
          <Route path="/admin/found-reports" element={<AdminFoundReportsPage />} />
          <Route path="/admin/matches" element={<AIMatchMonitoringPage />} />
          <Route path="/admin/false-matches" element={<FalseMatchHistoryPage />} />
          <Route path="/admin/feedback" element={<FeedbackAnalysisPage />} />
          <Route path="/admin/analytics" element={<AnalyticsReportsPage />} />
          <Route path="/admin/notifications" element={<NotificationsManagementPage />} />
          <Route path="/admin/settings" element={<SystemSettingsPage />} />
          <Route path="/admin/logs" element={<ActivityLogsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
