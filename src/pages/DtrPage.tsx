import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { addMonths, format, parseISO } from 'date-fns'
import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Fingerprint,
  TriangleAlert,
  UserX,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, Skeleton } from '@/components/ui/Misc'
import { statusTone } from '@/components/shared/AttendanceCard'
import { PunchCard } from '@/components/shared/PunchCard'
import { useAttendanceMonth, useAttendanceSummary, useToday } from '@/services/queries'
import type { AttendanceStatus, PunchKind } from '@/services/types'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

type StatusFilter = 'all' | 'present' | 'late' | 'absent' | 'leave'

const punchSlots: { key: PunchKind; label: string; short: string }[] = [
  { key: 'timeIn', label: 'Time In', short: 'In' },
  { key: 'breakOut', label: 'Break Out', short: 'Brk Out' },
  { key: 'breakIn', label: 'Break In', short: 'Brk In' },
  { key: 'timeOut', label: 'Time Out', short: 'Out' },
]

const filterTabs: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'present', label: 'Present' },
  { id: 'late', label: 'Late' },
  { id: 'absent', label: 'Absent' },
  { id: 'leave', label: 'Leave' },
]

const statusTile: Record<AttendanceStatus, string> = {
  present: 'bg-success-50 text-success',
  late: 'bg-warning-50 text-warning',
  absent: 'bg-danger-50 text-danger',
  leave: 'bg-violet-50 text-violet',
  rest: 'bg-bg text-muted',
  holiday: 'bg-primary-50 text-primary',
}

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

export function DtrPage() {
  const isDesktop = useIsDesktop()
  const [month, setMonth] = useState(() => new Date())
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const key = format(month, 'yyyy-MM')
  const { data, isLoading } = useAttendanceMonth(key)
  const today = useToday()
  const summary = useAttendanceSummary()

  const isCurrent = key === format(new Date(), 'yyyy-MM')
  const allDays = useMemo(() => [...(data ?? [])].reverse(), [data])

  const counts = useMemo(() => {
    const m: Record<StatusFilter, number> = { all: allDays.length, present: 0, late: 0, absent: 0, leave: 0 }
    for (const d of allDays) {
      if (d.status in m) m[d.status as StatusFilter] += 1
    }
    return m
  }, [allDays])

  const days = useMemo(
    () => (statusFilter === 'all' ? allDays : allDays.filter((d) => d.status === statusFilter)),
    [allDays, statusFilter],
  )

  const attendancePct =
    summary.data && summary.data.workingDays > 0
      ? Math.round((summary.data.presentDays / summary.data.workingDays) * 100)
      : null

  if (isDesktop) {
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Timekeeping</p>
            <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">Attendance &amp; DTR</h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Daily time records synced from APAY biometric logs. File a DTR discrepancy if any punch is missing.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Compact Month Stepper */}
            <div className="inline-flex h-9.5 items-center rounded-xl border border-line bg-surface p-0.5 shadow-2xs">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => {
                  setMonth((m) => addMonths(m, -1))
                  setStatusFilter('all')
                }}
                className="flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-bg hover:text-navy"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="min-w-36 px-2 text-center text-xs font-bold text-navy">{format(month, 'MMMM yyyy')}</span>
              <button
                type="button"
                aria-label="Next month"
                disabled={isCurrent}
                onClick={() => {
                  setMonth((m) => addMonths(m, 1))
                  setStatusFilter('all')
                }}
                className="flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-bg hover:text-navy disabled:opacity-35"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            {!isCurrent && (
              <button
                type="button"
                onClick={() => {
                  setMonth(new Date())
                  setStatusFilter('all')
                }}
                className="h-9.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-primary transition hover:border-primary/40 hover:bg-primary-50/40"
              >
                This month
              </button>
            )}

            <Link
              to="/app/requests"
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white shadow-xs transition hover:bg-primary-600"
            >
              File DTR fix <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* 4-Stat Hairline Summary Strip (matching APAY) */}
        <div className="card grid grid-cols-4 divide-x divide-line overflow-hidden">
          <div className="px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <Fingerprint className="size-3.5 text-primary" /> Today&apos;s Status
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-navy capitalize">
                {today.data?.timeIn ? today.data.status : 'Not yet in'}
              </span>
              {today.data && today.data.hoursWorked > 0 && (
                <span className="rounded-full bg-primary-50 px-2 py-0.25 text-[10.5px] font-bold text-primary tabular-nums">
                  {today.data.hoursWorked.toFixed(1)}h
                </span>
              )}
            </div>
          </div>
          <div className="bg-success-50/30 px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-success uppercase">
              <CalendarCheck className="size-3.5" /> Present days
            </p>
            <p className="mt-1 flex items-baseline gap-2 text-lg font-extrabold tracking-tight text-navy tabular-nums">
              <span>{summary.data ? summary.data.presentDays : '—'}</span>
              {attendancePct !== null && (
                <span className="text-xs font-semibold text-success">{attendancePct}% rate</span>
              )}
            </p>
          </div>
          <div className={cn('px-4 py-3.5', summary.data && summary.data.lateCount > 0 && 'bg-warning-50/35')}>
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-warning uppercase">
              <TriangleAlert className="size-3.5" /> Late arrivals
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">
              {summary.data ? summary.data.lateCount : '—'}
            </p>
          </div>
          <div className={cn('px-4 py-3.5', summary.data && summary.data.absences > 0 && 'bg-danger-50/35')}>
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-danger uppercase">
              <UserX className="size-3.5" /> Absences
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">
              {summary.data ? summary.data.absences : '—'}
            </p>
          </div>
        </div>

        {/* Today's Punches Horizontal Strip Card + Optional Geofence PunchCard */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              <h2 className="text-[13.5px] font-extrabold text-navy">
                Today&apos;s punches · {format(new Date(), 'EEEE, MMMM d, yyyy')}
              </h2>
            </div>
            <span className="text-xs text-muted">Synced via APAY</span>
          </div>
          <div className="grid grid-cols-4 divide-x divide-line">
            {punchSlots.map(({ key: slotKey, label }) => (
              <div key={slotKey} className="px-5 py-3.5">
                <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">{label}</p>
                <div className="mt-1 text-base font-extrabold text-navy tabular-nums">
                  {today.isLoading ? <Skeleton className="h-5 w-16" /> : formatTime(today.data?.[slotKey] ?? null)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <PunchCard />

        {/* Single-Row Unified Status Filter Toolbar */}
        <div className="card flex items-center justify-between gap-3 px-3.5 py-2.5">
          <div className="flex items-center gap-1 rounded-xl border border-line bg-bg/60 p-0.5">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition',
                    active ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums',
                      active ? 'bg-primary-50 text-primary' : 'bg-surface text-muted',
                    )}
                  >
                    {counts[tab.id]}
                  </span>
                </button>
              )
            })}
          </div>

          <p className="text-xs font-medium text-muted tabular-nums">
            Showing <b className="font-bold text-navy">{days.length}</b> of {allDays.length} records for{' '}
            {format(month, 'MMMM yyyy')}
          </p>
        </div>

        {/* Full-Width Zero-Clip DTR Table */}
        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="space-y-2.5 p-4">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : days.length === 0 ? (
            <div className="p-8 text-center">
              <EmptyState
                icon={Clock}
                title={statusFilter === 'all' ? 'No records yet' : `No ${statusFilter} days`}
                description={
                  statusFilter === 'all'
                    ? 'Your punches for this month will show up here.'
                    : 'Try switching back to All to see the full month.'
                }
              />
            </div>
          ) : (
            <table className="w-full table-fixed border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-bg/60 text-[10.5px] font-bold tracking-wider text-muted uppercase">
                  <th className="w-[22%] py-3 pr-3 pl-5">Date</th>
                  <th className="w-[13%] px-3 py-3">Time In</th>
                  <th className="w-[13%] px-3 py-3">Break Out</th>
                  <th className="w-[13%] px-3 py-3">Break In</th>
                  <th className="w-[13%] px-3 py-3">Time Out</th>
                  <th className="w-[12%] px-3 py-3 text-right">Hours</th>
                  <th className="w-[14%] py-3 pr-5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {days.map((d) => (
                  <tr key={d.date} className="transition hover:bg-primary-50/35">
                    <td className="py-3 pr-3 pl-5 font-semibold text-navy">
                      {format(parseISO(d.date), 'EEE, MMM d, yyyy')}
                    </td>
                    <td className="px-3 py-3 text-ink tabular-nums">{formatTime(d.timeIn)}</td>
                    <td className="px-3 py-3 text-ink tabular-nums">{formatTime(d.breakOut)}</td>
                    <td className="px-3 py-3 text-ink tabular-nums">{formatTime(d.breakIn)}</td>
                    <td className="px-3 py-3 text-ink tabular-nums">{formatTime(d.timeOut)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-navy tabular-nums">
                      {d.hoursWorked > 0 ? `${d.hoursWorked.toFixed(1)}h` : '—'}
                    </td>
                    <td className="py-3 pr-5 pl-3 text-right">
                      <Badge size="sm" tone={statusTone[d.status]}>
                        {d.status === 'rest' ? 'Rest day' : d.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">Attendance</h1>
          <p className="text-xs text-muted">Daily time records synced from APAY</p>
        </div>

        <Link
          to="/app/requests"
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-line bg-surface px-3 text-xs font-bold text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary"
        >
          File DTR fix <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-[minmax(0,370px)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        {/* Left Column on Desktop / Top Stack on Mobile */}
        <div className="min-w-0 space-y-4 lg:sticky lg:top-24">
          {/* Signature Deep Aznar Ocean Today's Attendance Hero Card */}
          <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift">
            <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
            <span
              aria-hidden
              className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-sky-300/20 blur-3xl"
            />
            <Clock aria-hidden className="pointer-events-none absolute top-5 right-4 size-24 text-white/[0.06]" />

            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.12em] text-sky-100/90 uppercase">Today&apos;s Punches</p>
                  <p className="mt-0.5 text-sm font-bold text-white">{format(new Date(), 'EEEE, MMM d, yyyy')}</p>
                </div>

                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold ring-1 backdrop-blur-xs',
                    today.data?.timeIn
                      ? 'bg-emerald-400/20 text-emerald-100 ring-emerald-300/30'
                      : 'bg-white/15 text-sky-100 ring-white/25',
                  )}
                >
                  <span className={cn('size-1.5 rounded-full', today.data?.timeIn ? 'bg-emerald-300' : 'bg-amber-300')} />
                  {today.data?.timeIn ? today.data.status : 'Not yet in'}
                </span>
              </div>

              {/* 4-Slot Frosted Punch Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                {punchSlots.map(({ key: slotKey, label }) => {
                  const val = today.data?.[slotKey] ?? null
                  return (
                    <div
                      key={slotKey}
                      className="rounded-2xl bg-white/12 px-3 py-2.5 ring-1 ring-white/20 backdrop-blur-md"
                    >
                      <p className="text-[10.5px] font-semibold text-sky-100/80">{label}</p>
                      <div className="mt-1 text-[15px] font-extrabold text-white tabular-nums">
                        {today.isLoading ? (
                          <span className="inline-block h-4 w-12 animate-pulse rounded bg-white/20" />
                        ) : (
                          formatTime(val)
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Footer Sync Info */}
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/15 pt-3 text-[11px] text-sky-100/85">
                <span className="inline-flex items-center gap-1.5">
                  <Fingerprint className="size-3.5 shrink-0 text-sky-200" />
                  Recorded through APAY
                </span>
                {today.data && today.data.hoursWorked > 0 && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-bold text-white tabular-nums">
                    {today.data.hoursWorked.toFixed(1)} hrs
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Optional Geo-Tagged Punch Card (auto-hides when geofence is off) */}
          <PunchCard />

          {/* Compact 3-Column Monthly Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <Card className="rounded-2xl p-3 text-center">
              <span className="mx-auto flex size-8 items-center justify-center rounded-xl bg-success-50 text-success">
                <CalendarCheck className="size-4" />
              </span>
              <p className="mt-2 text-lg leading-none font-extrabold text-navy tabular-nums">
                {summary.data ? summary.data.presentDays : '—'}
              </p>
              <p className="mt-1 text-[10.5px] font-semibold text-muted">
                Present{attendancePct !== null ? ` · ${attendancePct}%` : ''}
              </p>
            </Card>

            <Card className="rounded-2xl p-3 text-center">
              <span className="mx-auto flex size-8 items-center justify-center rounded-xl bg-warning-50 text-warning">
                <TriangleAlert className="size-4" />
              </span>
              <p className="mt-2 text-lg leading-none font-extrabold text-navy tabular-nums">
                {summary.data ? summary.data.lateCount : '—'}
              </p>
              <p className="mt-1 text-[10.5px] font-semibold text-muted">Late</p>
            </Card>

            <Card className="rounded-2xl p-3 text-center">
              <span className="mx-auto flex size-8 items-center justify-center rounded-xl bg-danger-50 text-danger">
                <UserX className="size-4" />
              </span>
              <p className="mt-2 text-lg leading-none font-extrabold text-navy tabular-nums">
                {summary.data ? summary.data.absences : '—'}
              </p>
              <p className="mt-1 text-[10.5px] font-semibold text-muted">Absent</p>
            </Card>
          </div>
        </div>

        {/* Right Column on Desktop / History Section on Mobile */}
        <section className="min-w-0 space-y-3">
          {/* Month Selector Bar */}
          <Card className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => {
                setMonth((m) => addMonths(m, -1))
                setStatusFilter('all')
              }}
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-bg text-navy transition hover:border-primary/40 hover:text-primary"
            >
              <ChevronLeft className="size-4" />
            </button>

            <div className="text-center">
              <h2 className="text-[15px] font-extrabold text-navy">{format(month, 'MMMM yyyy')}</h2>
              {!isCurrent && (
                <button
                  type="button"
                  onClick={() => {
                    setMonth(new Date())
                    setStatusFilter('all')
                  }}
                  className="text-[11px] font-bold text-primary hover:underline"
                >
                  Back to this month
                </button>
              )}
            </div>

            <button
              type="button"
              aria-label="Next month"
              disabled={isCurrent}
              onClick={() => {
                setMonth((m) => addMonths(m, 1))
                setStatusFilter('all')
              }}
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-bg text-navy transition hover:border-primary/40 hover:text-primary disabled:opacity-35"
            >
              <ChevronRight className="size-4" />
            </button>
          </Card>

          {/* Status Filter Pills */}
          <div className="no-scrollbar -mx-3.5 flex items-center gap-1.5 overflow-x-auto px-3.5 py-0.5 sm:mx-0 sm:px-0">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition',
                    active
                      ? 'bg-navy text-surface shadow-2xs'
                      : 'border border-line bg-surface text-muted hover:border-primary/35 hover:text-navy',
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.25 text-[10px] tabular-nums',
                      active ? 'bg-surface/20 text-surface' : 'bg-bg text-muted',
                    )}
                  >
                    {counts[tab.id]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Records: Mobile-Native Day Cards (< md) + Clean Table (md+) */}
          <Card className="overflow-hidden rounded-2xl">
            {isLoading ? (
              <div className="space-y-2.5 p-4">
                {Array.from({ length: 5 }, (_, i) => (
                  <Skeleton key={i} className="h-16 rounded-xl" />
                ))}
              </div>
            ) : days.length === 0 ? (
              <div className="p-6 text-center">
                <EmptyState
                  icon={Clock}
                  title={statusFilter === 'all' ? 'No records yet' : `No ${statusFilter} days`}
                  description={
                    statusFilter === 'all'
                      ? 'Your punches for this month will show up here.'
                      : 'Try switching back to All to see the full month.'
                  }
                />
              </div>
            ) : (
              <>
                {/* Mobile View: Crisp Vertical DTR Day Cards (Zero Horizontal Scroll) */}
                <div className="divide-y divide-line md:hidden">
                  {days.map((d) => {
                    const dateObj = parseISO(d.date)
                    const hasPunch = Boolean(d.timeIn || d.timeOut || d.breakOut || d.breakIn)
                    return (
                      <div key={d.date} className="p-3.5">
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={cn(
                                'flex w-10 shrink-0 flex-col items-center justify-center rounded-xl py-1 text-center',
                                statusTile[d.status],
                              )}
                            >
                              <span className="text-[9px] leading-none font-bold uppercase opacity-85">
                                {format(dateObj, 'EEE')}
                              </span>
                              <span className="mt-0.5 text-[14px] leading-none font-extrabold tabular-nums">
                                {format(dateObj, 'd')}
                              </span>
                            </div>
                            <div>
                              <p className="text-[13.5px] font-bold text-navy">{format(dateObj, 'MMMM d, yyyy')}</p>
                              <p className="text-[11px] text-muted tabular-nums">
                                {d.hoursWorked > 0 ? `${d.hoursWorked.toFixed(1)} hrs worked` : d.status === 'rest' ? 'Rest day' : 'No hours logged'}
                              </p>
                            </div>
                          </div>

                          <Badge size="sm" tone={statusTone[d.status]}>
                            {d.status === 'rest' ? 'Rest day' : d.status}
                          </Badge>
                        </div>

                        {hasPunch && (
                          <div className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-xl bg-bg p-2 text-center">
                            {punchSlots.map(({ key: slotKey, short }) => (
                              <div key={slotKey} className="min-w-0">
                                <p className="text-[9.5px] font-semibold text-muted">{short}</p>
                                <p className="mt-0.5 truncate text-[11px] font-bold text-navy tabular-nums">
                                  {formatTime(d[slotKey])}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Tablet / Desktop View: Clean Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-sm">
                    <thead className="bg-bg text-left text-xs font-semibold text-muted">
                      <tr>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-3 py-3">Time In</th>
                        <th className="px-3 py-3">Break Out</th>
                        <th className="px-3 py-3">Break In</th>
                        <th className="px-3 py-3">Time Out</th>
                        <th className="px-5 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {days.map((d) => (
                        <tr key={d.date} className="transition hover:bg-primary-50/50">
                          <td className="px-5 py-3 font-semibold text-navy">{format(parseISO(d.date), 'EEE, MMM d')}</td>
                          <td className="px-3 py-3 text-ink tabular-nums">{formatTime(d.timeIn)}</td>
                          <td className="px-3 py-3 text-ink tabular-nums">{formatTime(d.breakOut)}</td>
                          <td className="px-3 py-3 text-ink tabular-nums">{formatTime(d.breakIn)}</td>
                          <td className="px-3 py-3 text-ink tabular-nums">{formatTime(d.timeOut)}</td>
                          <td className="px-5 py-3 text-right">
                            <Badge size="sm" tone={statusTone[d.status]}>
                              {d.status === 'rest' ? 'Rest day' : d.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Card>
        </section>
      </div>
    </div>
  )
}
