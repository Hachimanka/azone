/**
 * AZONE ↔ aznar-api contract.
 * Money is always a decimal string (e.g. "24500.00") — never a float.
 * Dates are ISO strings.
 */

export type Employee = {
  id: string
  employeeNo: string
  firstName: string
  lastName: string
  fullName: string
  position: string
  department: string
  employmentType: 'Regular' | 'Probationary' | 'Contractual'
  email: string
  phone: string
  address: string
  birthday: string
  dateHired: string
  manager: string
  workSchedule: string
  govIds: { sss: string; philhealth: string; pagibig: string; tin: string }
  emergencyContact: { name: string; relation: string; phone: string }
  /** Profile picture as a data URL (256px square), or null to show initials */
  avatarUrl: string | null
}

/** `mustChangePassword`: signed in with an HR-issued password; AZONE shows only the change-password screen until it is replaced */
export type Session = { token: string; employee: Employee; mustChangePassword?: boolean }

export type MoneyLine = { label: string; amount: string }

export type Payslip = {
  id: string
  periodStart: string
  periodEnd: string
  payDate: string
  gross: string
  totalDeductions: string
  net: string
  earnings: MoneyLine[]
  deductions: MoneyLine[]
  status: 'released' | 'processing'
}

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'leave' | 'rest' | 'holiday'

export type AttendanceDay = {
  date: string
  timeIn: string | null
  breakOut: string | null
  breakIn: string | null
  timeOut: string | null
  status: AttendanceStatus
  hoursWorked: number
}

export type PunchKind = 'timeIn' | 'breakOut' | 'breakIn' | 'timeOut'

export type AttendanceSummary = { presentDays: number; workingDays: number; lateCount: number; absences: number }

export type LeaveType = 'vacation' | 'sick' | 'emergency' | 'birthday'

export type LeaveBalance = { type: LeaveType; label: string; available: number; used: number; total: number }

export type RequestStatus = 'pending' | 'approved' | 'rejected'

export type LeaveRequest = {
  id: string
  type: LeaveType
  startDate: string
  endDate: string
  days: number
  reason: string
  status: RequestStatus
  filedAt: string
}

export type NewLeaveRequest = Pick<LeaveRequest, 'type' | 'startDate' | 'endDate' | 'reason'>

/** Request types an employee can file now */
export type RequestKind =
  | 'coe'
  | 'schedule_change'
  | 'overtime'
  | 'maternity_leave'
  | 'paternity_leave'
  | 'solo_parent_leave'
  | 'study_leave'
  | 'other'
  | FilingKind

/** Time filings (checklist #73–77): structured `data`; approving one changes the time record or pay */
export type FilingKind = 'dtr_discrepancy' | 'no_dtr' | 'undertime' | 'official_business'

/** HH:mm, 24-hour */
export type Clock = string

export type FilingData = {
  dtr_discrepancy: { date: string; timeIn: Clock; breakOut: Clock | null; breakIn: Clock | null; timeOut: Clock }
  no_dtr: { date: string; timeIn: Clock; breakOut: Clock | null; breakIn: Clock | null; timeOut: Clock }
  undertime: { date: string; timeOut: Clock }
  official_business: { startDate: string; endDate: string; timeFrom: Clock | null; timeTo: Clock | null; location: string }
  overtime: { date: string; hours: number }
}

/** Retired types that can still appear on requests filed before they were removed */
export type LegacyRequestKind = 'reimbursement'

export type EmployeeRequest = {
  id: string
  kind: RequestKind | LegacyRequestKind
  title: string
  details: string
  status: RequestStatus
  filedAt: string
  /** Structured fields of a time filing (null for plain requests) */
  data?: Record<string, unknown> | null
}

export type NewEmployeeRequest = { kind: RequestKind; details: string; data?: FilingData[keyof FilingData] }

/* ---------------------------------- Loans (#78) ---------------------------------- */

export type LoanPayment = { periodId: string; period: string; payDate: string; amount: string }

export type Loan = {
  id: string
  name: string
  loanType: 'sss' | 'pagibig' | 'company' | 'cash_advance' | 'other'
  typeLabel: string
  principal?: string
  amortization: string
  balance?: string
  totalPaid: string
  startDate?: string
  active: boolean
  payments: LoanPayment[]
}

/* ------------------------------- Data privacy (#86) ------------------------------- */

export type PrivacyStatus = {
  version: string
  notice: string
  consentAt: string | null
  consentVersion: string | null
  /** False = the employee hasn't acknowledged the current notice yet */
  current: boolean
}

/* -------------------------------- AI inquiry (#81) -------------------------------- */

export type InquiryTurn = { role: 'user' | 'assistant'; content: string }
export type InquiryAnswer = { answer: string; source: 'ai' | 'builtin'; suggestions: string[] }

/* ------------------------------- Geo-tagging (#88) ------------------------------- */

export type GeofenceRule = { mode: 'off' | 'record' | 'enforce'; sites: { name: string; lat: number; lng: number; radius: number }[] }
export type GeoFix = { lat: number; lng: number; accuracy: number }
export type PunchResult = AttendanceDay & { geo: { site?: string; distance?: number; outside?: boolean } | null }

export type AnnouncementCategory = 'HR' | 'General' | 'Policy' | 'Event'
export type AnnouncementImageMode = 'background' | 'poster'

export type Announcement = {
  id: string
  category: AnnouncementCategory
  title: string
  excerpt: string
  body: string
  publishedAt: string
  /** Optional last day (YYYY-MM-DD, Manila) this announcement displays on AZONE */
  displayUntil?: string | null
  /** Optional background or poster image (data URL or HTTPS URL) */
  imageUrl?: string | null
  /** 'background' = photo behind text; 'poster' = clean poster/flyer display */
  imageMode?: AnnouncementImageMode
  commentCount?: number
  author: string
  pinned?: boolean
}

export type AnnouncementComment = {
  id: string
  announcementId: string
  authorName: string
  authorTitle: string
  avatarUrl: string | null
  body: string
  createdAt: string
  isMine: boolean
}

export type Notification = {
  id: string
  title: string
  body: string
  createdAt: string
  read: boolean
  link?: string
  kind: 'payslip' | 'leave' | 'announcement' | 'request' | 'attendance' | 'license'
}

export type CompanyInfo = {
  name: string
  about: string
  mission: string
  vision: string
  values: { title: string; description: string }[]
  offices: { name: string; address: string; phone: string }[]
  hotlines: { label: string; value: string }[]
  holidays: { date: string; name: string; type: 'Regular' | 'Special' }[]
}

export interface AzoneApi {
  login(email: string, password: string): Promise<Session>
  /** Queues a reset for HR (no email service). Resolves the same whether or not the account exists. */
  requestPasswordReset(email: string): Promise<void>
  /** Replaces the password and returns a fresh session (clears mustChangePassword) */
  changePassword(currentPassword: string, newPassword: string): Promise<Session>
  getMe(): Promise<Employee>
  updateContact(input: Pick<Employee, 'phone' | 'address' | 'emergencyContact'>): Promise<Employee>
  setAvatar(dataUrl: string): Promise<Employee>
  removeAvatar(): Promise<Employee>

  getPayslips(): Promise<Payslip[]>
  getPayslip(id: string): Promise<Payslip>

  getToday(): Promise<AttendanceDay>
  getAttendance(month: string): Promise<AttendanceDay[]>
  getAttendanceSummary(): Promise<AttendanceSummary>

  getLeaveBalances(): Promise<LeaveBalance[]>
  getLeaveRequests(): Promise<LeaveRequest[]>
  fileLeave(input: NewLeaveRequest): Promise<LeaveRequest>

  getRequests(): Promise<EmployeeRequest[]>
  createRequest(input: NewEmployeeRequest): Promise<EmployeeRequest>

  getLoans(): Promise<Loan[]>

  getPrivacy(): Promise<PrivacyStatus>
  acceptPrivacy(version: string): Promise<void>
  /** Everything HR holds about the employee, as JSON */
  exportMyData(): Promise<unknown>

  getInquiryStatus(): Promise<{ ai: boolean }>
  ask(question: string, history: InquiryTurn[]): Promise<InquiryAnswer>

  getGeofence(): Promise<GeofenceRule>
  punch(kind: PunchKind, geo: GeoFix | null): Promise<PunchResult>

  getAnnouncements(): Promise<Announcement[]>
  getAnnouncement(id: string): Promise<Announcement>
  getAnnouncementComments(id: string): Promise<AnnouncementComment[]>
  addAnnouncementComment(id: string, body: string): Promise<AnnouncementComment>
  deleteAnnouncementComment(id: string, commentId: string): Promise<void>

  getNotifications(): Promise<Notification[]>
  markNotificationsRead(ids?: string[]): Promise<void>

  getCompany(): Promise<CompanyInfo>
}
