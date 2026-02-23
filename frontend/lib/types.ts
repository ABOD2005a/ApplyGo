export type ApplicationStatus =
  | 'Wishlist'
  | 'Applied'
  | 'Phone Screen'
  | 'Interview'
  | 'Offer'
  | 'Rejected'
  | 'Accepted'

export interface JobApplication {
  id: string
  userId: string
  companyName: string
  jobTitle: string
  jobUrl?: string
  location?: string
  salaryRange?: string
  status: ApplicationStatus
  notes?: string
  cvUrl?: string
  appliedDate?: string
  createdAt: string
  updatedAt: string
  contacts?: Contact[]
  reminders?: Reminder[]
}

export interface Contact {
  id: string
  applicationId: string
  name: string
  role?: string
  email?: string
  phone?: string
  linkedinUrl?: string
}

export interface Reminder {
  id: string
  applicationId: string
  userId: string
  title: string
  message?: string
  remindAt: string
  isSent: boolean
  createdAt: string
  application?: Pick<JobApplication, 'companyName' | 'jobTitle'>
}

export interface DashboardStats {
  total: number
  byStatus: Record<ApplicationStatus, number>
  responseRate: number
  applicationsThisWeek: number
  applicationsThisMonth: number
  recentActivity: JobApplication[]
  dailyApplications: { date: string; count: number }[]
}

export const STATUS_COLORS: Record<ApplicationStatus, string> = {
  Wishlist: 'bg-gray-100 text-gray-700',
  Applied: 'bg-blue-100 text-blue-700',
  'Phone Screen': 'bg-yellow-100 text-yellow-700',
  Interview: 'bg-purple-100 text-purple-700',
  Offer: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
  Accepted: 'bg-emerald-100 text-emerald-700',
}

export const STATUS_ORDER: ApplicationStatus[] = [
  'Wishlist',
  'Applied',
  'Phone Screen',
  'Interview',
  'Offer',
  'Rejected',
  'Accepted',
]
