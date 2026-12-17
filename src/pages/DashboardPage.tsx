import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Banknote,
  Bot,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Film,
  Inbox,
  Landmark,
  Megaphone,
  PartyPopper,
  Pin,
  Plane,
  Send,
  Settings,
  Wallet,
} from 'lucide-react'
import { format } from 'date-fns'
import { AttendanceCard } from '@/components/shared/AttendanceCard'
import { PayslipSummary } from '@/components/shared/PayslipSummary'
import { AnnouncementBanner } from '@/components/shared/AnnouncementCard'
import { Avatar } from '@/components/ui/Avatar'
import { Dialog } from '@/components/ui/Dialog'
import { Skeleton } from '@/components/ui/Misc'
import { Button, buttonVariants } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'
import type { Announcement, AnnouncementCategory } from '@/services/types'
import { useAnnouncementReads } from '@/store/announcements'
import { useAuth } from '@/store/auth'
import {
  useAnnouncements,
  useAttendanceSummary,
  useLeaveBalances,
  useLeaveRequests,
  usePayslips,
  useRequests,
  useToday,
} from '@/services/queries'
import { formatDate, formatPeriod, formatPeso, formatTime, greeting } from '@/lib/format'

const categoryIcon: Record<AnnouncementCategory, typeof FileText> = {
  HR: CalendarDays,
  General: Settings,
  Policy: FileText,
  Event: PartyPopper,
}

/** Eye-catching non-blue gradients that pop cleanly against the deep Aznar Ocean hero. */
const heroCardGradient: Record<AnnouncementCategory, string> = {
  HR: 'from-[#f59e0b] via-[#ea580c] to-[#c2410c]',
  General: 'from-[#10b981] via-[#0d9488] to-[#0f766e]',
  Policy: 'from-[#8b5cf6] via-[#6d28d9] to-[#5b21b6]',
  Event: 'from-[#f43f5e] via-[#e11d48] to-[#be123c]',
}

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

/** Semantic top-bar & pill styles for APAY-style desktop announcement cards. */
const desktopCategoryMeta: Record<AnnouncementCategory, { bar: string; pill: string }> = {
  HR: { bar: 'bg-warning', pill: 'bg-warning-50 text-warning' },
  General: { bar: 'bg-success', pill: 'bg-success-50 text-success' },
  Policy: { bar: 'bg-violet', pill: 'bg-violet-50 text-violet' },
  Event: { bar: 'bg-danger', pill: 'bg-danger-50 text-danger' },
}

const rise = {
  hidden: { opacity: 0, y: 10 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.04, duration: 0.28 } }),
}

export function DashboardPage() {
  const isDesktop = useIsDesktop()
  const employee = useAuth((s) => s.session?.employee)
  const payslips = usePayslips()
  const summary = useAttendanceSummary()
  const today = useToday()
  const balances = useLeaveBalances()
  const leaves = useLeaveRequests()
  const requests = useRequests()
  const announcements = useAnnouncements()

  const readIds = useAnnouncementReads((s) => s.readIds)
  const markRead = useAnnouncementReads((s) => s.markRead)
  const markAllRead = useAnnouncementReads((s) => s.markAllRead)
  const readSet = useMemo(() => new Set(readIds), [readIds])

  const allAnnouncements = announcements.data ?? []
  const featuredList = allAnnouncements.slice(0, 5)
  const unreadCount = useMemo(
    () => allAnnouncements.filter((a) => !readSet.has(a.id)).length,
    [allAnnouncements, readSet],
  )

  const scrollerRef = useRef<HTMLDivElement>(null)
  const [activeIdx, setActiveIdx] = useState(0)

  const handleScroll = () => {
    const el = scrollerRef.current
    if (!el || !featuredList.length) return
    const center = el.scrollLeft + el.clientWidth / 2
    let closest = 0
    let minDist = Infinity
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i] as HTMLElement
      const childCenter = child.offsetLeft + child.offsetWidth / 2
      const dist = Math.abs(childCenter - center)
      if (dist < minDist) {
        minDist = dist
        closest = i
      }
    }
    setActiveIdx(closest)
  }

  const scrollTo = (idx: number) => {
    const el = scrollerRef.current
    if (!el) return
    const target = el.children[idx] as HTMLElement | undefined
    target?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    setActiveIdx(idx)
  }

  // Keep the last-opened announcement after closing so the dialog stays smooth during exit animation
  const [openAnnouncement, setOpenAnnouncement] = useState<Announcement | null>(null)
  const [announcementOpen, setAnnouncementOpen] = useState(false)

  const showAnnouncement = (a: Announcement) => {
    markRead(a.id)
    setOpenAnnouncement(a)
    setAnnouncementOpen(true)
  }

  const openIdx = openAnnouncement ? allAnnouncements.findIndex((x) => x.id === openAnnouncement.id) : -1
  const prevAnnouncement = openIdx > 0 ? allAnnouncements[openIdx - 1] : null
  const nextAnnouncement = openIdx >= 0 && openIdx < allAnnouncements.length - 1 ? allAnnouncements[openIdx + 1] : null

  const latestPayslip = payslips.data?.[0]
  const vacation = balances.data?.find((b) => b.type === 'vacation')
  const sick = balances.data?.find((b) => b.type === 'sick')
  const pendingLeaves = leaves.data?.filter((l) => l.status === 'pending').length ?? 0
  const pendingReqs = requests.data?.filter((r) => r.status === 'pending').length ?? 0
  const pendingTotal = leaves.data && requests.data ? pendingLeaves + pendingReqs : null
  const shortPeriod = latestPayslip
    ? `${format(new Date(latestPayslip.periodStart), 'MMM d')}–${format(new Date(latestPayslip.periodEnd), 'd')}`
    : ''

  const attendancePct =
    summary.data && summary.data.workingDays > 0
      ? Math.round((summary.data.presentDays / summary.data.workingDays) * 100)
      : null

  const announcementDialog = (
    <Dialog
      open={announcementOpen}
      onOpenChange={setAnnouncementOpen}
      title={openAnnouncement?.title ?? 'Announcement'}
      description={
        openAnnouncement ? `${formatDate(openAnnouncement.publishedAt, 'MMMM d, yyyy')} · ${openAnnouncement.author}` : undefined
      }
      header={openAnnouncement && <AnnouncementBanner item={openAnnouncement} />}
      footer={
        openAnnouncement && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevAnnouncement}
                onClick={() => prevAnnouncement && showAnnouncement(prevAnnouncement)}
                aria-label="Previous announcement"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-ink transition hover:border-primary/45 hover:text-primary disabled:opacity-35"
              >
                <ChevronLeft className="size-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={!nextAnnouncement}
                onClick={() => nextAnnouncement && showAnnouncement(nextAnnouncement)}
                aria-label="Next announcement"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-ink transition hover:border-primary/45 hover:text-primary disabled:opacity-35"
              >
                Next <ChevronRight className="size-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" onClick={() => setAnnouncementOpen(false)}>
                Close
              </Button>
              <Link to={`/app/announcements/${openAnnouncement.id}`} className={buttonVariants({ size: 'sm' })}>
                <Film className="size-3.5" /> Open in Reels
              </Link>
            </div>
          </div>
        )
      }
    >
      {openAnnouncement && (
        <div className="space-y-4 text-[14.5px] leading-relaxed text-ink">
          {openAnnouncement.imageUrl && openAnnouncement.imageMode === 'poster' && (
            <div className="overflow-hidden rounded-2xl border border-line bg-[#06223d]">
              <img
                src={openAnnouncement.imageUrl}
                alt={openAnnouncement.title}
                className="max-h-[58dvh] w-full object-contain"
              />
            </div>
          )}
          {openAnnouncement.body
            .split('\n\n')
            .filter(Boolean)
            .map((para, i) => (
              <p key={i} className="whitespace-pre-line">
                {para}
              </p>
            ))}
        </div>
      )}
    </Dialog>
  )

  if (isDesktop) {
    const recentSlips = (payslips.data ?? []).slice(0, 4)
    const desktopAnnouncements = allAnnouncements.slice(0, 3)

    return (
      <div className="space-y-5">
        {/* APAY-Style Executive Greeting Header + Quick Actions */}
        <div className="flex flex-row items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">
              {greeting()} · {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="text-[26px] font-extrabold tracking-tight text-navy">{employee?.fullName}</h1>
              {employee?.position && (
                <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  {employee.position}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[13px] text-muted">
              {employee?.department ? `${employee.department} · ` : ''}
              Company announcements, latest payroll, attendance, and leave credits at a glance.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {announcements.isSuccess && unreadCount > 0 && (
              <Link
                to="/app/announcements"
                className="inline-flex h-9.5 items-center gap-2 rounded-xl border border-warning/35 bg-warning-50/75 px-3.5 text-xs font-bold text-warning transition hover:border-warning hover:bg-warning-50"
              >
                <Megaphone className="size-3.5" />
                <span>Unread updates</span>
                <span className="rounded-full bg-warning px-1.5 py-0.25 text-[10px] font-extrabold text-white tabular-nums">
                  {unreadCount}
                </span>
              </Link>
            )}
            <Link to="/app/leaves" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-9.5 px-3.5 text-xs')}>
              <Plane className="size-3.5" /> File leave
            </Link>
            <Link
              to={latestPayslip ? `/app/payslips/${latestPayslip.id}` : '/app/payslips'}
              className={cn(buttonVariants({ size: 'sm' }), 'h-9.5 px-4 text-xs')}
            >
              <FileText className="size-3.5" /> View payslips
            </Link>
          </div>
        </div>

        {/* 4 Semantic Executive KPI Cards (matching APAY Dashboard) */}
        <div className="grid grid-cols-4 gap-3.5">
          <motion.div custom={0} variants={rise} initial="hidden" animate="show">
            <Link
              to={latestPayslip ? `/app/payslips/${latestPayslip.id}` : '/app/payslips'}
              className="group card flex h-full flex-col justify-between p-4.5 transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Banknote className="size-4.5" />
                </span>
                {latestPayslip && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                      latestPayslip.status === 'released' ? 'bg-success-50 text-success' : 'bg-warning-50 text-warning',
                    )}
                  >
                    {latestPayslip.status === 'released' ? 'Released' : 'Processing'}
                  </span>
                )}
              </div>
              <div className="mt-3">
                <p className="text-xs font-semibold text-muted">Latest net pay</p>
                <div className="mt-0.5 text-2xl font-extrabold tracking-tight text-navy tabular-nums">
                  {payslips.isLoading ? (
                    <Skeleton className="mt-1 h-7 w-28" />
                  ) : latestPayslip ? (
                    formatPeso(latestPayslip.net)
                  ) : (
                    '—'
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-muted">
                <span className="truncate">{latestPayslip ? shortPeriod : 'No released payslip yet'}</span>
                <ArrowRight className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
            </Link>
          </motion.div>

          <motion.div custom={1} variants={rise} initial="hidden" animate="show">
            <Link
              to="/app/dtr"
              className="group card flex h-full flex-col justify-between p-4.5 transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-9 items-center justify-center rounded-xl bg-success-50 text-success">
                  <Clock className="size-4.5" />
                </span>
                {attendancePct !== null && (
                  <span className="rounded-full bg-success-50 px-2 py-0.5 text-[10.5px] font-bold text-success tabular-nums">
                    {attendancePct}%
                  </span>
                )}
              </div>
              <div className="mt-3">
                <p className="text-xs font-semibold text-muted">Attendance this month</p>
                <div className="mt-0.5 text-2xl font-extrabold tracking-tight text-navy tabular-nums">
                  {summary.isLoading ? (
                    <Skeleton className="mt-1 h-7 w-20" />
                  ) : summary.data ? (
                    `${summary.data.presentDays} / ${summary.data.workingDays}d`
                  ) : (
                    '—'
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-muted">
                <span className="truncate">
                  {summary.data
                    ? `${summary.data.lateCount} late · ${summary.data.absences} absent`
                    : 'Daily time records'}
                </span>
                <ArrowRight className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
            </Link>
          </motion.div>

          <motion.div custom={2} variants={rise} initial="hidden" animate="show">
            <Link
              to="/app/leaves"
              className="group card flex h-full flex-col justify-between p-4.5 transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-9 items-center justify-center rounded-xl bg-violet-50 text-violet">
                  <CalendarDays className="size-4.5" />
                </span>
                {sick && (
                  <span className="rounded-full bg-bg px-2 py-0.5 text-[10.5px] font-bold text-muted tabular-nums">
                    SL {sick.available}d
                  </span>
                )}
              </div>
              <div className="mt-3">
                <p className="text-xs font-semibold text-muted">Vacation leave credits</p>
                <div className="mt-0.5 text-2xl font-extrabold tracking-tight text-navy tabular-nums">
                  {balances.isLoading ? (
                    <Skeleton className="mt-1 h-7 w-20" />
                  ) : vacation ? (
                    `${vacation.available} days`
                  ) : (
                    '—'
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-muted">
                <span className="truncate">
                  {vacation ? `Used ${vacation.used} of ${vacation.total} credits` : 'Leave balances'}
                </span>
                <ArrowRight className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
            </Link>
          </motion.div>

          <motion.div custom={3} variants={rise} initial="hidden" animate="show">
            <Link
              to="/app/requests"
              className={cn(
                'group card flex h-full flex-col justify-between p-4.5 transition hover:-translate-y-0.5 hover:shadow-md',
                pendingTotal && pendingTotal > 0 ? 'border-warning/35 hover:border-warning' : 'hover:border-primary/45',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'flex size-9 items-center justify-center rounded-xl',
                    pendingTotal && pendingTotal > 0 ? 'bg-warning-50 text-warning' : 'bg-success-50 text-success',
                  )}
                >
                  <Inbox className="size-4.5" />
                </span>
                {pendingTotal !== null && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                      pendingTotal > 0 ? 'bg-warning-50 text-warning' : 'bg-success-50 text-success',
                    )}
                  >
                    {pendingTotal > 0 ? 'In review' : 'All clear'}
                  </span>
                )}
              </div>
              <div className="mt-3">
                <p className="text-xs font-semibold text-muted">Pending requests</p>
                <div className="mt-0.5 text-2xl font-extrabold tracking-tight text-navy tabular-nums">
                  {pendingTotal !== null ? pendingTotal : <Skeleton className="mt-1 h-7 w-12" />}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-muted">
                <span className="truncate">
                  {pendingTotal === null
                    ? 'Checking filings…'
                    : pendingTotal === 0
                      ? 'No open requests'
                      : `${pendingLeaves} leave · ${pendingReqs} other`}
                </span>
                <ArrowRight className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
            </Link>
          </motion.div>
        </div>

        {/* Priority Latest Announcements Executive Card (matching APAY Announcements cards) */}
        <motion.div custom={4} variants={rise} initial="hidden" animate="show">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Megaphone className="size-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[14.5px] font-extrabold text-navy">Latest Announcements</h2>
                    {unreadCount > 0 ? (
                      <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10.5px] font-bold text-primary tabular-nums">
                        {unreadCount} new
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[10.5px] font-bold text-success">
                        <CheckCheck className="size-3" /> All caught up
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] text-muted">Company memos, policy updates, and HR notices from APAY</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllRead(allAnnouncements.map((a) => a.id))}
                    className="text-xs font-semibold text-muted transition hover:text-primary"
                  >
                    Mark all read
                  </button>
                )}
                <Link
                  to="/app/announcements"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  View all ({allAnnouncements.length}) <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            <div className="p-5">
              {announcements.isLoading ? (
                <div className="grid grid-cols-3 gap-4">
                  {Array.from({ length: 3 }, (_, i) => (
                    <Skeleton key={i} className="h-44 rounded-2xl" />
                  ))}
                </div>
              ) : desktopAnnouncements.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted">No company announcements right now.</p>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  {desktopAnnouncements.map((item) => {
                    const Icon = categoryIcon[item.category]
                    const meta = desktopCategoryMeta[item.category]
                    const unread = !readSet.has(item.id)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => showAnnouncement(item)}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
                      >
                        <div className={cn('h-1 w-full', meta.bar)} />
                        {item.imageUrl && (
                          <div className="h-32 w-full overflow-hidden border-b border-line bg-[#06223d]">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className={cn(
                                'h-full w-full transition duration-300 group-hover:scale-[1.03]',
                                item.imageMode === 'poster' ? 'object-contain' : 'object-cover',
                              )}
                            />
                          </div>
                        )}
                        <div className="flex flex-1 flex-col p-4">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                                  meta.pill,
                                )}
                              >
                                <Icon className="size-3" /> {item.category}
                              </span>
                              {item.pinned && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-bg px-2 py-0.5 text-[10px] font-bold text-muted">
                                  <Pin className="size-2.5" /> Pinned
                                </span>
                              )}
                              {unread && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary">
                                  <span className="size-1.5 rounded-full bg-primary" /> New
                                </span>
                              )}
                            </div>
                            <span className="shrink-0 text-[11px] font-medium text-muted tabular-nums">
                              {formatDate(item.publishedAt, 'MMM d')}
                            </span>
                          </div>

                          <h3 className="mt-2.5 line-clamp-2 text-[14.5px] leading-snug font-extrabold text-navy transition group-hover:text-primary">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{item.excerpt}</p>

                          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                            <div className="flex min-w-0 items-center gap-2">
                              <Avatar name={item.author} className="size-6 shrink-0 text-[9px] ring-1" />
                              <span className="truncate text-[11.5px] font-semibold text-ink">{item.author}</span>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-bold text-primary">
                              Read <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Bottom Operational Row: Recent Payslips + Today's Attendance & Quick Links */}
        <div className="grid grid-cols-12 gap-5">
          {/* Left: Recent Payslips Card */}
          <motion.div custom={5} variants={rise} initial="hidden" animate="show" className="col-span-7">
            <div className="card flex h-full flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                    <Wallet className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-[14px] font-extrabold text-navy">Recent payslips</h2>
                    <p className="text-[11px] text-muted">Latest semi-monthly cut-offs released from APAY</p>
                  </div>
                </div>
                <Link to="/app/payslips" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                  All payslips <ArrowRight className="size-3.5" />
                </Link>
              </div>

              {latestPayslip && (
                <div className="grid grid-cols-3 divide-x divide-line border-b border-line bg-bg/40">
                  <div className="px-5 py-3">
                    <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Latest gross</p>
                    <p className="mt-0.5 text-sm font-extrabold text-navy tabular-nums">{formatPeso(latestPayslip.gross)}</p>
                  </div>
                  <div className="px-5 py-3">
                    <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Deductions</p>
                    <p className="mt-0.5 text-sm font-extrabold text-ink tabular-nums">
                      {formatPeso(latestPayslip.totalDeductions)}
                    </p>
                  </div>
                  <div className="bg-primary-50/45 px-5 py-3">
                    <p className="text-[10px] font-bold tracking-wider text-primary uppercase">Latest net pay</p>
                    <p className="mt-0.5 text-sm font-extrabold text-primary tabular-nums">{formatPeso(latestPayslip.net)}</p>
                  </div>
                </div>
              )}

              {payslips.isLoading ? (
                <div className="space-y-2.5 p-5">
                  {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : recentSlips.length === 0 ? (
                <p className="p-8 text-center text-xs text-muted">No payslips released yet.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {recentSlips.map((slip, idx) => (
                    <li key={slip.id}>
                      <Link
                        to={`/app/payslips/${slip.id}`}
                        className="group flex items-center justify-between gap-4 px-5 py-3 transition hover:bg-primary-50/35"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-[13px] font-bold text-navy group-hover:text-primary">
                              {formatPeriod(slip.periodStart, slip.periodEnd)}
                            </p>
                            {idx === 0 && (
                              <span className="rounded-full bg-success-50 px-1.5 py-0.25 text-[10px] font-bold text-success">
                                Latest
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted">Paid {formatDate(slip.payDate, 'MMM d, yyyy')}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <div className="text-right">
                            <p className="text-[13.5px] font-extrabold text-navy tabular-nums">{formatPeso(slip.net)}</p>
                            <p className="text-[10.5px] text-muted tabular-nums">Gross {formatPeso(slip.gross)}</p>
                          </div>
                          <ArrowRight className="size-3.5 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>

          {/* Right: Today's Attendance & Quick Actions Card */}
          <motion.div custom={6} variants={rise} initial="hidden" animate="show" className="col-span-5">
            <div className="card flex h-full flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success">
                    <Clock className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-[14px] font-extrabold text-navy">Today&apos;s attendance</h2>
                    <p className="text-[11px] text-muted">{format(new Date(), 'EEEE, MMMM d')}</p>
                  </div>
                </div>
                <Link to="/app/dtr" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                  Full DTR <ArrowRight className="size-3.5" />
                </Link>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      ['Time In', today.data?.timeIn ?? null],
                      ['Break Out', today.data?.breakOut ?? null],
                      ['Break In', today.data?.breakIn ?? null],
                      ['Time Out', today.data?.timeOut ?? null],
                    ] as const
                  ).map(([label, val]) => (
                    <div key={label} className="rounded-xl border border-line bg-bg/60 px-3.5 py-2.5">
                      <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">{label}</p>
                      <p className="mt-1 text-[15px] font-extrabold text-navy tabular-nums">
                        {today.isLoading ? <Skeleton className="h-5 w-14" /> : formatTime(val)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Quick Workspace Shortcuts */}
                <div className="mt-4 border-t border-line pt-4">
                  <p className="mb-2.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">Quick actions</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { to: '/app/leaves', label: 'File leave', icon: Plane, tile: 'bg-success-50 text-success' },
                      { to: '/app/requests', label: 'Submit request', icon: Send, tile: 'bg-warning-50 text-warning' },
                      { to: '/app/loans', label: 'View loans', icon: Landmark, tile: 'bg-violet-50 text-violet' },
                      { to: '/app/ask', label: 'Ask HR AI', icon: Bot, tile: 'bg-primary-50 text-primary' },
                    ].map(({ to, label, icon: Icon, tile }) => (
                      <Link
                        key={to}
                        to={to}
                        className="group flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-navy transition hover:border-primary/40 hover:bg-primary-50/40 hover:text-primary"
                      >
                        <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-lg', tile)}>
                          <Icon className="size-3.5" />
                        </span>
                        <span className="truncate">{label}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {announcementDialog}
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Seamless Deep Ocean Hero Canvas (blends directly into the #06223d mobile Topbar) */}
      <motion.div
        custom={0}
        variants={rise}
        initial="hidden"
        animate="show"
        className="-mx-3.5 sm:-mx-6 lg:col-span-12 lg:mx-0"
      >
        <div className="relative overflow-hidden rounded-b-[28px] bg-gradient-to-b from-[#06223d] via-[#0b4a7d] to-[#11649d] px-4 pt-4 pb-12 text-white sm:px-6 sm:pt-5 sm:pb-13 lg:rounded-[28px] lg:px-7 lg:pt-6 lg:pb-14">
          <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
          <span
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-12 size-56 rounded-full bg-sky-300/20 blur-3xl"
          />

          {/* Clean Greeting Row (single avatar lives in the seamless Topbar above) */}
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wide text-sky-100/85">
                {greeting()} · {format(new Date(), 'EEE, MMM d')}
              </p>
              <h1 className="mt-0.5 truncate text-[20px] leading-tight font-extrabold tracking-tight text-white sm:text-2xl">
                {employee?.fullName}
              </h1>
              {employee?.position && (
                <p className="mt-0.5 truncate text-[11.5px] text-sky-100/75">
                  {employee.position}
                  {employee.department ? ` · ${employee.department}` : ''}
                </p>
              )}
            </div>

            {announcements.isSuccess && unreadCount > 0 ? (
              <Link
                to="/app/announcements"
                className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/18 px-3 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/25"
              >
                <span className="size-1.5 animate-pulse rounded-full bg-white" />
                {unreadCount} new
              </Link>
            ) : (
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white/90 ring-1 ring-white/20">
                <CheckCheck className="size-3.5" /> All read
              </span>
            )}
          </div>

          {/* #1 PRIORITY: Latest Announcements Carousel */}
          <section aria-labelledby="latest-announcements-heading" className="relative mt-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2
                id="latest-announcements-heading"
                className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.1em] text-sky-100 uppercase"
              >
                <Megaphone className="size-3.5 -rotate-6" /> Latest Announcements
              </h2>
              <div className="flex items-center gap-2.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllRead(allAnnouncements.map((a) => a.id))}
                    className="text-[11px] font-semibold text-sky-100/85 transition hover:text-white"
                  >
                    Mark read
                  </button>
                )}
                <Link
                  to="/app/announcements"
                  className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-white hover:underline"
                >
                  View all <ChevronRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {announcements.isLoading ? (
              <div className="h-44 animate-pulse rounded-2xl bg-white/15" />
            ) : featuredList.length === 0 ? (
              <div className="rounded-2xl border border-white/20 bg-white/12 p-5 text-center text-sm text-white/90">
                No announcements right now.
              </div>
            ) : (
              <>
                <div
                  ref={scrollerRef}
                  onScroll={handleScroll}
                  className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[8vw] py-1 sm:mx-0 sm:px-0 lg:gap-4"
                >
                  {featuredList.map((item, idx) => {
                    const Icon = categoryIcon[item.category]
                    const unread = !readSet.has(item.id)
                    const isActive = idx === activeIdx
                    const isPoster = Boolean(item.imageUrl && item.imageMode === 'poster')
                    const hasBg = Boolean(item.imageUrl && item.imageMode !== 'poster')
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => showAnnouncement(item)}
                        className={cn(
                          'group relative flex w-[84vw] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-left text-white shadow-[0_14px_30px_-10px_rgba(3,18,36,0.55)] ring-1 ring-inset ring-white/25 transition-all duration-300 active:scale-[0.985] sm:w-[360px] sm:snap-start lg:w-[calc(33.333%-0.7rem)] lg:p-5',
                          !isActive && 'scale-[0.96] opacity-85 sm:scale-100 sm:opacity-100',
                          !item.imageUrl && heroCardGradient[item.category],
                          item.imageUrl && 'bg-[#06223d]',
                        )}
                      >
                        {item.imageUrl ? (
                          <>
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                            />
                            <span
                              aria-hidden
                              className={cn(
                                'pointer-events-none absolute inset-0 bg-gradient-to-t',
                                hasBg
                                  ? 'from-black/85 via-black/45 to-black/35'
                                  : 'from-black/75 via-transparent to-black/35',
                              )}
                            />
                          </>
                        ) : (
                          <>
                            <span
                              aria-hidden
                              className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-white/20 blur-2xl"
                            />
                            <Icon
                              aria-hidden
                              className="pointer-events-none absolute right-2 bottom-8 size-24 text-white/10 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                            />
                          </>
                        )}

                        <div className="relative">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-0.5 text-[10.5px] font-bold text-white ring-1 ring-white/20 backdrop-blur-xs">
                                <Icon className="size-3" /> {item.category}
                              </span>
                              {item.pinned && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 text-[10.5px] font-bold text-white ring-1 ring-white/20 backdrop-blur-xs">
                                  <Pin className="size-2.5 text-amber-200" /> Pinned
                                </span>
                              )}
                              {unread && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[9.5px] font-extrabold text-[#0c1a2e] shadow-xs">
                                  <span className="size-1.5 animate-pulse rounded-full bg-[#ea580c]" /> NEW
                                </span>
                              )}
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold text-white/90 drop-shadow-2xs">
                              {formatDate(item.publishedAt, 'MMM d')}
                            </span>
                          </div>

                          {!isPoster ? (
                            <>
                              <h3 className="mt-2.5 line-clamp-2 text-[18.5px] leading-snug font-extrabold tracking-tight text-white drop-shadow-2xs">
                                {item.title}
                              </h3>
                              {item.excerpt && (
                                <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-white/90">{item.excerpt}</p>
                              )}
                            </>
                          ) : (
                            <div className="h-24" />
                          )}
                        </div>

                        <div className="relative mt-3.5 flex items-center justify-between gap-2 border-t border-white/20 pt-2.5">
                          <div className="flex min-w-0 items-center gap-2">
                            <Avatar name={item.author} className="size-6 shrink-0 text-[9px] ring-2 ring-white/35" />
                            <span className="truncate text-[11.5px] font-semibold text-white/95">
                              {isPoster ? item.title : item.author}
                            </span>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#0c1a2e] shadow-xs transition group-hover:scale-105">
                            {isPoster ? 'View' : 'Read'} <ArrowRight className="size-3" />
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {featuredList.length > 1 && (
                  <div className="mt-3 flex items-center justify-center gap-1.5">
                    {featuredList.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => scrollTo(idx)}
                        aria-label={`Show announcement ${idx + 1}`}
                        className={cn(
                          'h-1.5 rounded-full transition-all duration-300',
                          idx === activeIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70',
                        )}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* Crisp Floating 4-Icon Quick-Action Dock */}
        <div className="relative z-10 -mt-7 px-3.5 sm:px-6 lg:mx-auto lg:max-w-2xl lg:px-0">
          <div className="grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-2 shadow-lift lg:gap-2 lg:p-2">
            {[
              { to: '/app/dtr', label: 'My DTR', icon: Clock, tone: 'bg-primary-50 text-primary' },
              { to: '/app/leaves', label: 'File Leave', icon: Plane, tone: 'bg-success-50 text-success' },
              { to: '/app/payslips', label: 'Payslips', icon: Wallet, tone: 'bg-violet-50 text-violet' },
              {
                to: '/app/requests',
                label: 'Requests',
                icon: Send,
                tone: 'bg-warning-50 text-warning',
                count: pendingTotal ?? 0,
              },
            ].map(({ to, label, icon: Icon, tone, count }) => (
              <Link
                key={to}
                to={to}
                className="group flex flex-col items-center gap-1.5 rounded-xl py-2 text-center transition hover:bg-bg active:scale-95 lg:flex-row lg:justify-center lg:gap-2.5 lg:px-3 lg:py-2"
              >
                <span
                  className={cn(
                    'relative flex size-10 items-center justify-center rounded-2xl transition group-hover:scale-105 lg:size-9 lg:rounded-xl',
                    tone,
                  )}
                >
                  <Icon className="size-4.5 lg:size-4" />
                  {count && count > 0 ? (
                    <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-warning text-[9.5px] font-bold text-white ring-2 ring-surface">
                      {count}
                    </span>
                  ) : null}
                </span>
                <span className="text-[11px] font-bold text-navy lg:text-xs">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Recent Payslip (mobile: right below dock; laptop: paired left with Today's Attendance) */}
      <motion.div
        custom={1}
        variants={rise}
        initial="hidden"
        animate="show"
        className="flex lg:order-3 lg:col-span-6 [&>*]:flex-1"
      >
        <PayslipSummary />
      </motion.div>

      {/* Compact 2x2 Mobile / 4-col Laptop Metric Cards */}
      <motion.div
        custom={2}
        variants={rise}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:order-2 lg:col-span-12 lg:grid-cols-4 lg:gap-4"
      >
        <Link
          to={latestPayslip ? `/app/payslips/${latestPayslip.id}` : '/app/payslips'}
          className="card group flex items-center gap-3 rounded-2xl p-3.5 transition hover:border-primary/35"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <Wallet className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-muted">Latest payslip</p>
            <p className="truncate text-[15px] font-extrabold text-navy">
              {latestPayslip ? shortPeriod : payslips.isSuccess ? '—' : '…'}
            </p>
            <p
              className={cn(
                'truncate text-[10.5px] font-semibold',
                latestPayslip?.status === 'released' ? 'text-success' : 'text-muted',
              )}
            >
              {latestPayslip ? (latestPayslip.status === 'released' ? 'Released' : 'Processing') : 'None yet'}
            </p>
          </div>
        </Link>

        <Link
          to="/app/dtr"
          className="card group flex items-center gap-3 rounded-2xl p-3.5 transition hover:border-primary/35"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success">
            <Clock className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-muted">Attendance</p>
            <p className="truncate text-[15px] font-extrabold text-navy tabular-nums">
              {summary.data ? `${summary.data.presentDays}/${summary.data.workingDays}d` : '—'}
            </p>
            <p className="truncate text-[10.5px] font-semibold text-muted">
              {attendancePct !== null ? `${attendancePct}% this month` : 'This month'}
            </p>
          </div>
        </Link>

        <Link
          to="/app/leaves"
          className="card group flex items-center gap-3 rounded-2xl p-3.5 transition hover:border-primary/35"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet">
            <CalendarDays className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-muted">Leave balance</p>
            <p className="truncate text-[15px] font-extrabold text-navy tabular-nums">
              {vacation ? `${vacation.available} days` : '—'}
            </p>
            <p className="truncate text-[10.5px] font-semibold text-muted">
              {sick ? `VL · SL ${sick.available}d` : 'Vacation leave'}
            </p>
          </div>
        </Link>

        <Link
          to="/app/requests"
          className="card group flex items-center gap-3 rounded-2xl p-3.5 transition hover:border-primary/35"
        >
          <span
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-xl',
              pendingTotal && pendingTotal > 0 ? 'bg-warning-50 text-warning' : 'bg-success-50 text-success',
            )}
          >
            <Inbox className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-muted">Requests</p>
            <p className="truncate text-[15px] font-extrabold text-navy tabular-nums">{pendingTotal ?? '—'}</p>
            <p className="truncate text-[10.5px] font-semibold text-muted">
              {pendingTotal === null
                ? 'Checking…'
                : pendingTotal === 0
                  ? 'All clear'
                  : `${pendingLeaves}L · ${pendingReqs} other`}
            </p>
          </div>
        </Link>
      </motion.div>

      {/* Today's Attendance */}
      <motion.div custom={3} variants={rise} initial="hidden" animate="show" className="flex [&>*]:flex-1">
        <AttendanceCard />
      </motion.div>

      {announcementDialog}
    </div>
  )
}
