import { eachDayOfInterval, format, isWeekend, parseISO } from 'date-fns'
import type { AzoneApi, AttendanceDay, EmployeeRequest, LeaveRequest, PunchKind, RequestKind } from '../types'
import * as db from './data'

/** In-memory stand-in for aznar-api, so the app works before the backend exists. */

const wait = <T>(value: T, ms = 350): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms))

class NotFoundError extends Error {
  status = 404
}

let today: AttendanceDay = db.buildTodayRecord()

const requestTitles: Record<RequestKind, string> = {
  coe: 'Certificate of Employment',
  schedule_change: 'Schedule Change',
  overtime: 'Overtime Request',
  maternity_leave: 'Maternity Leave',
  paternity_leave: 'Paternity Leave',
  solo_parent_leave: 'Solo Parent Leave',
  study_leave: 'Study Leave',
  other: 'Other Request',
  dtr_discrepancy: 'DTR Discrepancy',
  no_dtr: 'No DTR',
  undertime: 'Undertime',
  official_business: 'Official Business',
}

const punchOrder: PunchKind[] = ['timeIn', 'breakOut', 'breakIn', 'timeOut']

/** Rough stand-in for the API's built-in helper (used when no Claude key is set) */
function mockAnswer(q: string) {
  const s = q.toLowerCase()
  if (/leave|credit|vacation|sick/.test(s))
    return `You have ${db.leaveBalances.map((b) => `${b.available} ${b.label.toLowerCase()}`).join(', ')} day(s) left.`
  if (/loan|balance/.test(s)) return db.loans.filter((l) => l.active).map((l) => `${l.typeLabel}: ₱${l.balance ?? '0.00'} left, ₱${l.amortization} per cut-off.`).join(' ')
  if (/payslip|salary|net|pay/.test(s)) {
    const p = db.payslips[0]
    return `Your latest payslip (${p.periodStart} to ${p.periodEnd}): gross ₱${p.gross}, deductions ₱${p.totalDeductions}, net ₱${p.net}.`
  }
  if (/holiday/.test(s)) return `Next holiday: ${db.company.holidays[0]?.name ?? 'none listed'} (${db.company.holidays[0]?.date ?? '—'}).`
  return 'I can answer questions about your leave credits, payslips, loans, attendance and holidays. For anything else, please file a request with HR.'
}

export const mockApi: AzoneApi = {
  // Demo: a password starting with "temp" acts like an HR-issued one, to preview the forced change screen
  async login(email, password) {
    return wait({ token: `mock.${btoa(email)}`, employee: db.employee, mustChangePassword: /^temp/i.test(password) }, 700)
  },
  requestPasswordReset: () => wait(undefined, 600),
  async changePassword(currentPassword, newPassword) {
    if (newPassword === currentPassword) throw new Error('Choose a password different from your current one')
    return wait({ token: `mock.${btoa(db.employee.email)}`, employee: db.employee, mustChangePassword: false }, 700)
  },
  getMe: () => wait(db.employee),
  async updateContact(input) {
    Object.assign(db.employee, input)
    return wait(db.employee, 500)
  },
  async setAvatar(dataUrl) {
    db.employee.avatarUrl = dataUrl
    return wait(db.employee, 500)
  },
  async removeAvatar() {
    db.employee.avatarUrl = null
    return wait(db.employee, 300)
  },

  getPayslips: () => wait(db.payslips),
  async getPayslip(id) {
    const slip = db.payslips.find((p) => p.id === id)
    if (!slip) throw new NotFoundError('Payslip not found')
    return wait(slip)
  },

  async getToday() {
    if (today.date !== format(new Date(), 'yyyy-MM-dd')) today = db.buildTodayRecord()
    return wait(today)
  },
  getAttendance: (month) => wait(db.buildMonth(month)),
  async getAttendanceSummary() {
    const days = db.buildMonth(format(new Date(), 'yyyy-MM'))
    const now = new Date()
    const all = eachDayOfInterval({ start: new Date(now.getFullYear(), now.getMonth(), 1), end: new Date(now.getFullYear(), now.getMonth() + 1, 0) })
    const presentDays = days.filter((d) => d.status === 'present' || d.status === 'late').length + (today.timeIn ? 1 : 0)
    return wait({
      presentDays,
      workingDays: all.filter((d) => !isWeekend(d)).length,
      lateCount: days.filter((d) => d.status === 'late').length,
      absences: days.filter((d) => d.status === 'absent').length,
    })
  },

  getLeaveBalances: () => wait(db.leaveBalances),
  getLeaveRequests: () => wait(db.leaveRequests),
  async fileLeave(input) {
    const workdays = eachDayOfInterval({ start: parseISO(input.startDate), end: parseISO(input.endDate) }).filter((d) => !isWeekend(d))
    const leave: LeaveRequest = {
      ...input,
      id: `lv_${Date.now()}`,
      days: Math.max(1, workdays.length),
      status: 'pending',
      filedAt: new Date().toISOString(),
    }
    db.leaveRequests.unshift(leave)
    return wait(leave, 600)
  },

  getRequests: () => wait(db.requests),
  async createRequest(input) {
    const request: EmployeeRequest = {
      ...input,
      id: `rq_${Date.now()}`,
      title: requestTitles[input.kind],
      status: 'pending',
      filedAt: new Date().toISOString(),
    }
    db.requests.unshift(request)
    return wait(request, 600)
  },

  getLoans: () => wait(db.loans),

  getPrivacy: () => wait(db.privacy),
  async acceptPrivacy(version) {
    if (version !== db.privacy.version) throw new Error('The privacy notice was updated — please read the new version')
    Object.assign(db.privacy, { current: true, consentVersion: version, consentAt: new Date().toISOString() })
    return wait(undefined, 400)
  },
  exportMyData: () =>
    wait({ exportedAt: new Date().toISOString(), profile: db.employee, leaves: db.leaveRequests, requests: db.requests, loans: db.loans, payslips: db.payslips }, 600),

  getInquiryStatus: () => wait({ ai: false }),
  ask: (question) => wait({ answer: mockAnswer(question), source: 'builtin' as const, suggestions: db.inquirySuggestions }, 700),

  getGeofence: () => wait(db.geofence),
  async punch(kind, geo) {
    if (today.date !== format(new Date(), 'yyyy-MM-dd')) today = db.buildTodayRecord()
    const next = punchOrder.find((k) => !today[k])
    if (next !== kind) throw new Error(next ? `Next punch should be ${next}` : 'You have already timed out today')
    today = { ...today, [kind]: new Date().toISOString(), status: today.status === 'absent' ? 'present' : today.status }
    const site = db.geofence.sites[0]
    return wait({ ...today, geo: geo && site ? { site: site.name, distance: 0, outside: false } : null }, 500)
  },

  getAnnouncements: () => wait(db.announcements),
  async getAnnouncement(id) {
    const item = db.announcements.find((a) => a.id === id)
    if (!item) throw new NotFoundError('Announcement not found')
    return wait(item)
  },
  getAnnouncementComments: () => wait([]),
  addAnnouncementComment: async (id, body) =>
    wait({
      id: `cmt_${Date.now()}`,
      announcementId: id,
      authorName: db.employee.fullName,
      authorTitle: db.employee.position,
      avatarUrl: db.employee.avatarUrl,
      body,
      createdAt: new Date().toISOString(),
      isMine: true,
    }),
  deleteAnnouncementComment: () => wait(undefined),

  // Mirrors aznar-api: notifications older than 30 days are deleted when the list is loaded
  async getNotifications() {
    const cutoff = Date.now() - 30 * 864e5
    db.notifications.splice(0, db.notifications.length, ...db.notifications.filter((n) => new Date(n.createdAt).getTime() >= cutoff))
    return wait(db.notifications, 200)
  },
  async markNotificationsRead(ids) {
    db.notifications.forEach((n) => {
      if (!ids || ids.includes(n.id)) n.read = true
    })
    return wait(undefined, 150)
  },

  getCompany: () => wait(db.company),
}
