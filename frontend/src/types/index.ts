export type Role = 'family' | 'volunteer' | 'admin'

export type MatchStatus =
  | 'Processing'
  | 'Potential Match'
  | 'Pending Verification'
  | 'Approved'
  | 'Rejected'
  | 'No Match'
  | 'Under Review'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  phone?: string
  status: 'Active' | 'Pending' | 'Suspended'
  createdAt: string
}

export interface MissingPerson {
  id: number
  personId: string
  fullName: string
  age: number
  gender: 'Male' | 'Female' | 'Other'
  lastSeenLocation: string
  missingDate: string
  height?: string
  identifyingMarks?: string
  description: string
  contactInfo: string
  photoUrl?: string
  has_photo?: boolean
  familyId: number
  status: 'Active' | 'Found' | 'Closed'
  registeredAt: string
}

export interface FoundPersonReport {
  id: number
  reportId: string
  foundLocation: string
  foundDate: string
  description: string
  photoUrl?: string
  has_photo?: boolean
  volunteerId: number
  status: MatchStatus
  createdAt: string
}

export interface MatchResult {
  id: number
  matchId: string
  missingPersonId: number
  missingPersonName: string
  foundReportId: number
  similarity: number
  euclideanDistance?: number
  status: MatchStatus
  qualityWarnings: string[]
  modelVersion: string
  threshold: number
  createdAt: string
}

export interface Notification {
  id: number
  userId: number
  title: string
  message: string
  type: 'match' | 'verification' | 'account' | 'system'
  read: boolean
  createdAt: string
}

export interface ActivityLog {
  id: number
  userId: number
  userName: string
  action: string
  entity: string
  entityId?: string
  timestamp: string
  ipAddress?: string
}

export interface RejectionFeedback {
  id: number
  matchId: number
  reason: string
  comments?: string
  submittedAt: string
}

export interface MonthlyStat {
  month: string
  missingRegistrations: number
  foundReports: number
  matches: number
  approvals: number
  rejections: number
}
