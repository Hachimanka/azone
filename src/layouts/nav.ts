import {
  Bot,
  Building2,
  CalendarDays,
  Clock,
  FileText,
  House,
  Landmark,
  Megaphone,
  Send,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export const mainNav: NavItem[] = [
  { to: '/app', label: 'Dashboard', icon: House, end: true },
  { to: '/app/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/app/payslips', label: 'Payslip', icon: FileText },
  { to: '/app/leaves', label: 'Leaves', icon: CalendarDays },
  { to: '/app/dtr', label: 'Attendance', icon: Clock },
  { to: '/app/requests', label: 'Requests', icon: Send },
  { to: '/app/loans', label: 'Loans', icon: Landmark },
  { to: '/app/ask', label: 'Ask HR', icon: Bot },
]

/** Grouped desktop sidebar navigation mirroring APAY's clean executive workspace shell. */
export const desktopNavGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Overview',
    items: [
      { to: '/app', label: 'Dashboard', icon: House, end: true },
      { to: '/app/announcements', label: 'Announcements', icon: Megaphone },
    ],
  },
  {
    label: 'Pay & Time',
    items: [
      { to: '/app/payslips', label: 'Payslips', icon: FileText },
      { to: '/app/dtr', label: 'Attendance', icon: Clock },
      { to: '/app/leaves', label: 'Leaves', icon: CalendarDays },
    ],
  },
  {
    label: 'Requests & Benefits',
    items: [
      { to: '/app/requests', label: 'Requests', icon: Send },
      { to: '/app/loans', label: 'Loans', icon: Landmark },
      { to: '/app/ask', label: 'Ask HR', icon: Bot },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/app/profile', label: 'My Profile', icon: UserRound },
      { to: '/app/company', label: 'Company Info', icon: Building2 },
      { to: '/app/privacy', label: 'Data Privacy', icon: ShieldCheck },
    ],
  },
]

