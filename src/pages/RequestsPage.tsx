import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowRight,
  Baby,
  BadgeCheck,
  Briefcase,
  CalendarClock,
  CalendarDays,
  CalendarX2,
  ChevronRight,
  ClockAlert,
  FileText,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  MessageSquare,
  Plus,
  Send,
  Timer,
  TimerOff,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { EmptyState, Skeleton } from '@/components/ui/Misc'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useCreateRequest, useLeaveRequests, useRequests } from '@/services/queries'
import type { EmployeeRequest, FilingKind, NewEmployeeRequest, RequestKind, RequestStatus } from '@/services/types'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

type PlainKind = Exclude<RequestKind, FilingKind | 'overtime'>
type TimeKind = FilingKind | 'overtime'
type CatalogTab = 'time' | 'docs'
type StatusFilter = 'all' | RequestStatus

const kinds: Record<PlainKind, { label: string; icon: typeof Send; hint: string }> = {
  coe: { label: 'Certificate of Employment', icon: BadgeCheck, hint: 'For loans, visas & more' },
  schedule_change: { label: 'Schedule Change', icon: CalendarClock, hint: 'Shift or rest-day change' },
  maternity_leave: { label: 'Maternity Leave', icon: Baby, hint: '105 days (RA 11210)' },
  paternity_leave: { label: 'Paternity Leave', icon: HandHeart, hint: '7 days (RA 8187)' },
  solo_parent_leave: { label: 'Solo Parent Leave', icon: HeartHandshake, hint: '7 days/yr (RA 11861)' },
  study_leave: { label: 'Study Leave', icon: GraduationCap, hint: 'Exams or review' },
  other: { label: 'Others (specify)', icon: MessageSquare, hint: 'Anything else for HR' },
}

const filings: Record<TimeKind, { label: string; icon: typeof Send; hint: string }> = {
  dtr_discrepancy: { label: 'DTR Discrepancy', icon: ClockAlert, hint: 'Wrong time in or out' },
  no_dtr: { label: 'No DTR', icon: CalendarX2, hint: 'Worked but no punches' },
  undertime: { label: 'Undertime', icon: TimerOff, hint: 'Left before end of shift' },
  official_business: { label: 'Official Business', icon: Briefcase, hint: 'Work outside the office' },
  overtime: { label: 'Overtime', icon: Timer, hint: 'Hours beyond 8 a day' },
}

const iconFor = (kind: string) => kinds[kind as PlainKind]?.icon ?? filings[kind as TimeKind]?.icon ?? FileText
const isTimeFiling = (kind: string) => kind in filings

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

const statusTabs: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
]

/** One-line summary of a filing's structured fields */
function filingSummary(r: EmployeeRequest) {
  const d = r.data as Record<string, string | number | null> | null | undefined
  if (!d) return null
  const t = (v: unknown) => (v ? String(v) : '')
  const day = (v: unknown) => (v ? formatDate(String(v), 'MMM d, yyyy') : '')
  switch (r.kind) {
    case 'dtr_discrepancy':
    case 'no_dtr':
      return `${day(d.date)} · ${t(d.timeIn)}–${t(d.timeOut)}`
    case 'undertime':
      return `${day(d.date)} · left ${t(d.timeOut)}`
    case 'official_business': {
      const range = d.endDate && d.endDate !== d.startDate ? `${day(d.startDate)} – ${day(d.endDate)}` : day(d.startDate)
      return `${range}${d.timeFrom ? ` · ${t(d.timeFrom)}–${t(d.timeTo)}` : ''} · ${t(d.location)}`
    }
    case 'overtime':
      return d.date ? `${day(d.date)} · ${t(d.hours)} hrs` : null
    default:
      return null
  }
}

const schema = z.object({
  kind: z.enum(Object.keys(kinds) as [PlainKind, ...PlainKind[]]),
  details: z.string().trim().min(5, 'Please add a few details'),
})

type FormValues = z.infer<typeof schema>

export function RequestsPage() {
  const isDesktop = useIsDesktop()
  const requests = useRequests()
  const leaves = useLeaveRequests()
  const [catalogTab, setCatalogTab] = useState<CatalogTab>('time')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [kind, setKind] = useState<PlainKind | null>(null)
  const [filing, setFiling] = useState<TimeKind | null>(null)

  const list = requests.data ?? []
  const pendingLeaves = leaves.data?.filter((l) => l.status === 'pending').length ?? 0

  const statusCounts = useMemo(() => {
    const map: Record<StatusFilter, number> = { all: list.length, pending: 0, approved: 0, rejected: 0 }
    for (const r of list) map[r.status] += 1
    return map
  }, [list])

  const filtered = useMemo(
    () => (statusFilter === 'all' ? list : list.filter((r) => r.status === statusFilter)),
    [list, statusFilter],
  )

  if (isDesktop) {
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">HR Filings</p>
            <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">Requests</h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Submit DTR corrections, overtime, official business, or HR document requests directly to APAY.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-9.5 px-3.5 text-xs" onClick={() => setFiling('dtr_discrepancy')}>
              <ClockAlert className="size-3.5" /> File DTR fix
            </Button>
            <Button variant="outline" size="sm" className="h-9.5 px-3.5 text-xs" onClick={() => setFiling('overtime')}>
              <Timer className="size-3.5" /> File overtime
            </Button>
            <Button size="sm" className="h-9.5 px-4 text-xs" onClick={() => setKind('coe')}>
              <Plus className="size-4" /> New request
            </Button>
          </div>
        </div>

        {/* 4-Stat Hairline Summary Strip */}
        <div className="card grid grid-cols-4 divide-x divide-line overflow-hidden">
          <div className="px-4 py-3.5">
            <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">Total filed</p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">{statusCounts.all}</p>
          </div>
          <div className={cn('px-4 py-3.5', statusCounts.pending > 0 && 'bg-warning-50/40')}>
            <p
              className={cn(
                'text-[10.5px] font-bold tracking-wider uppercase',
                statusCounts.pending > 0 ? 'text-warning' : 'text-muted',
              )}
            >
              Pending review
            </p>
            <p
              className={cn(
                'mt-1 text-lg font-extrabold tracking-tight tabular-nums',
                statusCounts.pending > 0 ? 'text-warning' : 'text-navy',
              )}
            >
              {statusCounts.pending}
            </p>
          </div>
          <div className="bg-success-50/30 px-4 py-3.5">
            <p className="text-[10.5px] font-bold tracking-wider text-success uppercase">Approved</p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-success tabular-nums">{statusCounts.approved}</p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">Rejected</p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">{statusCounts.rejected}</p>
          </div>
        </div>

        {pendingLeaves > 0 && (
          <Link
            to="/app/leaves"
            className="flex items-center gap-3 rounded-2xl border border-warning/30 bg-warning-50/60 px-4 py-3 text-xs font-medium text-ink transition hover:border-warning"
          >
            <CalendarDays className="size-4 shrink-0 text-warning" />
            <span className="flex-1">
              You also have <b className="font-bold text-navy">{pendingLeaves}</b> pending leave{' '}
              {pendingLeaves === 1 ? 'request' : 'requests'} under Leaves.
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-primary">
              View leaves <ArrowRight className="size-3.5" />
            </span>
          </Link>
        )}

        {/* 2-Column APAY Workspace: Quick-File Catalog (left) + Submitted History Table (right) */}
        <div className="grid grid-cols-12 items-start gap-5">
          {/* Left: Structured Filing Catalog Card */}
          <div className="card col-span-4 overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <h2 className="text-[13.5px] font-extrabold text-navy">File a request</h2>
              <div className="inline-flex rounded-lg border border-line bg-bg/60 p-0.5" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={catalogTab === 'time'}
                  onClick={() => setCatalogTab('time')}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[11px] font-semibold transition',
                    catalogTab === 'time' ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                  )}
                >
                  Time ({Object.keys(filings).length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={catalogTab === 'docs'}
                  onClick={() => setCatalogTab('docs')}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[11px] font-semibold transition',
                    catalogTab === 'docs' ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                  )}
                >
                  HR Docs ({Object.keys(kinds).length})
                </button>
              </div>
            </div>

            <div className="divide-y divide-line">
              {catalogTab === 'time'
                ? (Object.keys(filings) as TimeKind[]).map((k) => {
                    const { label, icon: Icon, hint } = filings[k]
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setFiling(k)}
                        className="group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-primary-50/35"
                      >
                        <span className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold text-navy group-hover:text-primary">{label}</p>
                          <p className="truncate text-[11px] text-muted">{hint}</p>
                        </div>
                        <ChevronRight className="size-4 shrink-0 text-muted/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </button>
                    )
                  })
                : (Object.keys(kinds) as PlainKind[]).map((k) => {
                    const { label, icon: Icon, hint } = kinds[k]
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKind(k)}
                        className="group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-primary-50/35"
                      >
                        <span className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold text-navy group-hover:text-primary">{label}</p>
                          <p className="truncate text-[11px] text-muted">{hint}</p>
                        </div>
                        <ChevronRight className="size-4 shrink-0 text-muted/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </button>
                    )
                  })}
            </div>
          </div>

          {/* Right: Unified Filter + Requests Table */}
          <div className="col-span-8 min-w-0 space-y-3.5">
            <div className="card flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-1 rounded-xl border border-line bg-bg/60 p-0.5">
                {statusTabs.map((tab) => {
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
                        {statusCounts[tab.id]}
                      </span>
                    </button>
                  )
                })}
              </div>

              <span className="text-xs font-medium text-muted tabular-nums">{filtered.length} records</span>
            </div>

            <div className="card overflow-hidden">
              {requests.isLoading ? (
                <div className="space-y-2.5 p-4">
                  {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="h-11 w-full" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <div className="p-8 text-center">
                  <EmptyState
                    icon={Send}
                    title={statusFilter === 'all' ? 'No requests yet' : `No ${statusFilter} requests`}
                    description="Choose a time filing or HR document on the left to submit a request."
                  />
                </div>
              ) : (
                <table className="w-full table-fixed border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-line bg-bg/60 text-[10.5px] font-bold tracking-wider text-muted uppercase">
                      <th className="w-[28%] py-3 pr-3 pl-5">Request</th>
                      <th className="w-[42%] px-3 py-3">Details</th>
                      <th className="w-[15%] px-3 py-3">Filed</th>
                      <th className="w-[15%] py-3 pr-5 pl-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((r) => {
                      const Icon = iconFor(r.kind)
                      const summaryText = filingSummary(r)
                      const timeTile = isTimeFiling(r.kind)
                      return (
                        <tr key={r.id} className="transition hover:bg-primary-50/35">
                          <td className="py-3.5 pr-3 pl-5">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={cn(
                                  'flex size-8 shrink-0 items-center justify-center rounded-lg',
                                  timeTile ? 'bg-violet-50 text-violet' : 'bg-primary-50 text-primary',
                                )}
                              >
                                <Icon className="size-4" />
                              </span>
                              <span className="truncate font-bold text-navy">{r.title}</span>
                            </div>
                          </td>
                          <td className="px-3 py-3.5">
                            {summaryText && (
                              <p className="truncate text-xs font-semibold text-ink">{summaryText}</p>
                            )}
                            {r.details && <p className="truncate text-xs text-muted">{r.details}</p>}
                          </td>
                          <td className="px-3 py-3.5 text-xs text-muted tabular-nums">
                            {formatDate(r.filedAt, 'MMM d, yyyy')}
                          </td>
                          <td className="py-3.5 pr-5 pl-3 text-right">
                            <StatusBadge status={r.status} />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {kind && <NewRequestDialog kind={kind} onClose={() => setKind(null)} />}
        {filing && <FilingDialog kind={filing} onClose={() => setFiling(null)} />}
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">Requests</h1>
          <p className="text-xs text-muted">Time filings, HR documents &amp; approvals</p>
        </div>

        <Button size="sm" onClick={() => setKind('coe')}>
          <Plus className="size-4" /> New
        </Button>
      </div>

      {/* Mobile: vertical stack (untouched); Laptop: Hero + Filing Catalog on left, My Requests history on right */}
      <div className="space-y-4 sm:space-y-5 lg:grid lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-4">
      {/* Signature Deep Aznar Ocean Requests Hero Card */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift sm:p-6">
        <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
        <span
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-sky-300/20 blur-3xl"
        />
        <Send aria-hidden className="pointer-events-none absolute top-5 right-4 size-24 text-white/[0.06]" />

        <div className="relative">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold tracking-[0.12em] text-sky-100/90 uppercase">Request Status</span>
            {statusCounts.pending > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-100 ring-1 ring-amber-300/30">
                <span className="size-1.5 animate-pulse rounded-full bg-amber-300" />
                {statusCounts.pending} in review
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-100 ring-1 ring-emerald-300/30">
                All clear
              </span>
            )}
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[32px] leading-none font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
              {requests.isLoading ? '—' : statusCounts.pending}
            </span>
            <span className="text-sm font-semibold text-sky-100/85">
              pending {statusCounts.pending === 1 ? 'request' : 'requests'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-sky-100/80 tabular-nums">
            {statusCounts.approved} approved · {statusCounts.all} total filed
          </p>

          {/* Quick-File Frosted Shortcuts */}
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-white/12 p-2.5 ring-1 ring-white/20 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setFiling('dtr_discrepancy')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-2.5 py-2 text-[11.5px] font-extrabold text-[#06223d] shadow-xs transition hover:scale-[1.02]"
            >
              <ClockAlert className="size-3.5 text-[#0b4a7d]" /> DTR Fix
            </button>
            <button
              type="button"
              onClick={() => setFiling('overtime')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 px-2.5 py-2 text-[11.5px] font-bold text-white ring-1 ring-white/20 transition hover:bg-white/25"
            >
              <Timer className="size-3.5" /> Overtime
            </button>
            <button
              type="button"
              onClick={() => setKind('coe')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 px-2.5 py-2 text-[11.5px] font-bold text-white ring-1 ring-white/20 transition hover:bg-white/25"
            >
              <BadgeCheck className="size-3.5" /> COE
            </button>
          </div>
        </div>
      </section>

      {/* Pending Leaves Banner (when applicable) */}
      {pendingLeaves > 0 && (
        <Link
          to="/app/leaves"
          className="card group flex items-center gap-3 rounded-2xl border-warning/30 bg-warning-50/40 px-4 py-3 transition hover:border-warning"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-warning-50 text-warning">
            <CalendarDays className="size-4.5" />
          </span>
          <p className="min-w-0 flex-1 text-xs font-medium text-ink sm:text-sm">
            You also have <b className="text-navy">{pendingLeaves}</b> pending leave{' '}
            {pendingLeaves === 1 ? 'request' : 'requests'}.
          </p>
          <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
        </Link>
      )}

      {/* Tabbed Quick-File Catalog (replaces 12 stacked cards on mobile) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-extrabold tracking-tight text-navy">File a Request</h2>
          <div className="inline-flex rounded-xl border border-line bg-surface p-0.5 shadow-2xs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={catalogTab === 'time'}
              onClick={() => setCatalogTab('time')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-bold transition',
                catalogTab === 'time' ? 'bg-primary text-white shadow-2xs' : 'text-muted hover:text-navy',
              )}
            >
              Time ({Object.keys(filings).length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={catalogTab === 'docs'}
              onClick={() => setCatalogTab('docs')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-bold transition',
                catalogTab === 'docs' ? 'bg-primary text-white shadow-2xs' : 'text-muted hover:text-navy',
              )}
            >
              Documents ({Object.keys(kinds).length})
            </button>
          </div>
        </div>

        {catalogTab === 'time' ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {(Object.keys(filings) as TimeKind[]).map((k) => {
              const { label, icon: Icon, hint } = filings[k]
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFiling(k)}
                  className="card card-hover group flex items-center gap-3 rounded-2xl p-3.5 text-left transition active:scale-[0.99]"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet">
                    <Icon className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-navy group-hover:text-primary">{label}</p>
                    <p className="truncate text-[11.5px] text-muted">{hint}</p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted/70 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </button>
              )
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {(Object.keys(kinds) as PlainKind[]).map((k) => {
              const { label, icon: Icon, hint } = kinds[k]
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className="card card-hover group flex items-center gap-3 rounded-2xl p-3.5 text-left transition active:scale-[0.99]"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                    <Icon className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-navy group-hover:text-primary">{label}</p>
                    <p className="truncate text-[11.5px] text-muted">{hint}</p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted/70 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </button>
              )
            })}
          </div>
        )}
      </section>
        </div>

      {/* Filterable Submitted Requests History */}
      <section className="min-w-0 space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-[15px] font-extrabold tracking-tight text-navy">My Requests</h2>
          <span className="text-xs font-semibold text-muted tabular-nums">{filtered.length} total</span>
        </div>

        <div className="no-scrollbar -mx-3.5 flex items-center gap-1.5 overflow-x-auto px-3.5 py-0.5 sm:mx-0 sm:px-0">
          {statusTabs.map((tab) => {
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
                  {statusCounts[tab.id]}
                </span>
              </button>
            )
          })}
        </div>

        <Card className="divide-y divide-line overflow-hidden rounded-2xl">
          {requests.isLoading ? (
            Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="p-4">
                <Skeleton className="h-14 rounded-xl" />
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="p-6 text-center">
              <EmptyState
                icon={Send}
                title={statusFilter === 'all' ? 'No requests yet' : `No ${statusFilter} requests`}
                description={
                  statusFilter === 'all'
                    ? 'Pick a time filing or document request above to submit to HR.'
                    : 'Switch filters to view your other requests.'
                }
              />
            </div>
          ) : (
            filtered.map((r) => {
              const Icon = iconFor(r.kind)
              const summaryText = filingSummary(r)
              const timeTile = isTimeFiling(r.kind)
              return (
                <div key={r.id} className="flex items-start gap-3 px-3.5 py-3.5 sm:gap-4 sm:px-5 sm:py-4">
                  <span
                    className={cn(
                      'mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl',
                      timeTile ? 'bg-violet-50 text-violet' : 'bg-primary-50 text-primary',
                    )}
                  >
                    <Icon className="size-4.5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-navy sm:text-[15px]">{r.title}</p>
                        <p className="text-[11px] font-medium text-muted">Filed {formatDate(r.filedAt, 'MMM d, yyyy')}</p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>

                    {summaryText && (
                      <p className="mt-2 inline-block max-w-full truncate rounded-lg bg-bg px-2.5 py-1 text-[11.5px] font-semibold text-ink">
                        {summaryText}
                      </p>
                    )}

                    {r.details && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">{r.details}</p>}
                  </div>
                </div>
              )
            })
          )}
        </Card>
      </section>
      </div>

      {kind && <NewRequestDialog kind={kind} onClose={() => setKind(null)} />}
      {filing && <FilingDialog kind={filing} onClose={() => setFiling(null)} />}
    </div>
  )
}

function NewRequestDialog({ kind, onClose }: { kind: PlainKind; onClose: () => void }) {
  const create = useCreateRequest()
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { kind, details: '' } })
  const selected = watch('kind')
  const isLeave = selected.endsWith('_leave')

  const onSubmit = handleSubmit(async (values) => {
    await create.mutateAsync(values)
    onClose()
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="New request" description="HR will update you through notifications.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Request type">
          <Select {...register('kind')}>
            {Object.entries(kinds).map(([value, k]) => (
              <option key={value} value={value}>
                {k.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={selected === 'other' ? 'Please specify' : 'Details'} error={errors.details?.message}>
          <Textarea
            placeholder={
              selected === 'other' ? 'What do you need from HR?' : isLeave ? 'Start and end dates, and anything HR should know…' : 'Purpose, dates…'
            }
            {...register('details')}
          />
        </Field>
        {create.error && (
          <p className="rounded-xl bg-danger-50 px-3 py-2 text-xs font-semibold text-danger">{create.error.message}</p>
        )}
        <Button type="submit" className="w-full" disabled={create.isPending}>
          {create.isPending ? 'Sending…' : 'Send request'}
        </Button>
      </form>
    </Dialog>
  )
}

/** Today in the phone's local time (Philippines), as yyyy-MM-dd */
function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const filingNotes: Record<TimeKind, string> = {
  dtr_discrepancy: 'Enter the correct times for that day. Once HR approves, your time record is corrected (the old times stay in the audit trail).',
  no_dtr: 'For a day you worked but have no punches. Once HR approves, a time record is created for that day.',
  undertime: 'Undertime is unpaid (no work, no pay). Filing records the reason so HR can mark it as excused.',
  official_business: 'Approved official business counts as time worked: no absence, late or undertime. Leave the times blank for whole days.',
  overtime: 'Only hours beyond 8 in a day count as overtime. HR checks them against your punches before approving.',
}

/** Structured time filing: each kind has its own fields; `details` carries the reason */
function FilingDialog({ kind, onClose }: { kind: TimeKind; onClose: () => void }) {
  const create = useCreateRequest()
  const today = todayIso()
  const [v, setV] = useState({
    date: today,
    startDate: today,
    endDate: today,
    timeIn: '08:00',
    breakOut: '12:00',
    breakIn: '13:00',
    timeOut: kind === 'undertime' ? '15:00' : '17:00',
    timeFrom: '',
    timeTo: '',
    location: '',
    hours: '1',
    reason: '',
  })
  const [error, setError] = useState<string | null>(null)
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }))
  const hasPunches = kind === 'dtr_discrepancy' || kind === 'no_dtr'

  /** Same rules the API applies (services/filings.ts), checked here for quicker feedback */
  function build(): NewEmployeeRequest | string {
    const details = v.reason.trim()
    if (details.length < 5) return 'Please give a reason (at least 5 characters)'
    switch (kind) {
      case 'dtr_discrepancy':
      case 'no_dtr':
        if (!v.date || !v.timeIn || !v.timeOut) return 'Enter the date, time in and time out'
        if (!!v.breakOut !== !!v.breakIn) return 'Enter both break times, or neither'
        if (v.date > today) return 'This can’t be filed for a future date'
        return { kind, details, data: { date: v.date, timeIn: v.timeIn, breakOut: v.breakOut || null, breakIn: v.breakIn || null, timeOut: v.timeOut } }
      case 'undertime':
        if (!v.date || !v.timeOut) return 'Enter the date and the time you left'
        if (v.date > today) return 'This can’t be filed for a future date'
        return { kind, details, data: { date: v.date, timeOut: v.timeOut } }
      case 'official_business':
        if (!v.startDate || !v.endDate) return 'Enter the dates'
        if (v.endDate < v.startDate) return 'End date must be on or after the start date'
        if (!!v.timeFrom !== !!v.timeTo) return 'Enter both times, or neither for whole days'
        if (v.location.trim().length < 2) return 'Where was the official business?'
        return {
          kind,
          details,
          data: { startDate: v.startDate, endDate: v.endDate, timeFrom: v.timeFrom || null, timeTo: v.timeTo || null, location: v.location.trim() },
        }
      case 'overtime': {
        const hours = Number(v.hours)
        if (!v.date) return 'Enter the date'
        if (!(hours >= 0.5 && hours <= 16) || (hours * 2) % 1 !== 0) return 'Hours must be 0.5 to 16, in whole or half hours'
        return { kind, details, data: { date: v.date, hours } }
      }
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const input = build()
    if (typeof input === 'string') return setError(input)
    setError(null)
    try {
      await create.mutateAsync(input)
      onClose()
    } catch {
      // shown below from create.error
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={filings[kind].label} description={filingNotes[kind]}>
      <form onSubmit={submit} className="space-y-4">
        {kind === 'official_business' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="From">
                <Input type="date" value={v.startDate} onChange={set('startDate')} />
              </Field>
              <Field label="To">
                <Input type="date" value={v.endDate} min={v.startDate} onChange={set('endDate')} />
              </Field>
              <Field label="Time from (optional)">
                <Input type="time" value={v.timeFrom} onChange={set('timeFrom')} />
              </Field>
              <Field label="Time to (optional)">
                <Input type="time" value={v.timeTo} onChange={set('timeTo')} />
              </Field>
            </div>
            <Field label="Place">
              <Input placeholder="e.g. Port of Cebu, client office" value={v.location} onChange={set('location')} maxLength={200} />
            </Field>
          </>
        ) : (
          <Field label="Date">
            <Input type="date" value={v.date} max={kind === 'overtime' ? undefined : today} onChange={set('date')} />
          </Field>
        )}

        {hasPunches && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Time in">
              <Input type="time" value={v.timeIn} onChange={set('timeIn')} />
            </Field>
            <Field label="Time out">
              <Input type="time" value={v.timeOut} onChange={set('timeOut')} />
            </Field>
            <Field label="Break out (optional)">
              <Input type="time" value={v.breakOut} onChange={set('breakOut')} />
            </Field>
            <Field label="Break in (optional)">
              <Input type="time" value={v.breakIn} onChange={set('breakIn')} />
            </Field>
          </div>
        )}

        {kind === 'undertime' && (
          <Field label="Time you left">
            <Input type="time" value={v.timeOut} onChange={set('timeOut')} />
          </Field>
        )}

        {kind === 'overtime' && (
          <Field label="Overtime hours (beyond 8)">
            <Input type="number" min={0.5} max={16} step={0.5} value={v.hours} onChange={set('hours')} />
          </Field>
        )}

        <Field label="Reason">
          <Textarea placeholder="What happened, or what the work was for…" value={v.reason} onChange={set('reason')} maxLength={1000} />
        </Field>

        {(error || create.error) && (
          <p className="rounded-xl bg-danger-50 px-3 py-2 text-xs font-semibold text-danger">{error ?? create.error?.message}</p>
        )}
        <Button type="submit" className="w-full" disabled={create.isPending}>
          {create.isPending ? 'Sending…' : 'File for HR approval'}
        </Button>
      </form>
    </Dialog>
  )
}
