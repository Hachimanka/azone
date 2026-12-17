import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { ArrowRight, Cake, CalendarDays, CalendarPlus, HeartPulse, Palmtree, Siren } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { EmptyState, Skeleton } from '@/components/ui/Misc'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useFileLeave, useLeaveBalances, useLeaveRequests } from '@/services/queries'
import type { LeaveBalance, LeaveType, RequestStatus } from '@/services/types'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

type StatusFilter = 'all' | RequestStatus

const leaveMeta: Record<
  LeaveType,
  {
    icon: typeof Palmtree
    label: string
    shortLabel: string
    tile: string
    bar: string
    track: string
    activeRing: string
  }
> = {
  vacation: {
    icon: Palmtree,
    label: 'Vacation Leave',
    shortLabel: 'Vacation',
    tile: 'bg-primary-50 text-primary',
    bar: 'bg-primary',
    track: 'bg-primary-50',
    activeRing: 'border-primary bg-primary-50/70 text-primary',
  },
  sick: {
    icon: HeartPulse,
    label: 'Sick Leave',
    shortLabel: 'Sick',
    tile: 'bg-danger-50 text-danger',
    bar: 'bg-danger',
    track: 'bg-danger-50',
    activeRing: 'border-danger bg-danger-50/70 text-danger',
  },
  emergency: {
    icon: Siren,
    label: 'Emergency Leave',
    shortLabel: 'Emergency',
    tile: 'bg-warning-50 text-warning',
    bar: 'bg-warning',
    track: 'bg-warning-50',
    activeRing: 'border-warning bg-warning-50/70 text-warning',
  },
  birthday: {
    icon: Cake,
    label: 'Birthday Leave',
    shortLabel: 'Birthday',
    tile: 'bg-violet-50 text-violet',
    bar: 'bg-violet',
    track: 'bg-violet-50',
    activeRing: 'border-violet bg-violet-50/70 text-violet',
  },
}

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

const schema = z
  .object({
    type: z.enum(['vacation', 'sick', 'emergency', 'birthday']),
    startDate: z.string().min(1, 'Pick a start date'),
    endDate: z.string().min(1, 'Pick an end date'),
    reason: z.string().trim().min(3, 'Tell us briefly why'),
  })
  .refine((v) => v.endDate >= v.startDate, { path: ['endDate'], message: 'End date must be on or after the start date' })

type FormValues = z.infer<typeof schema>

function formatLeaveRange(startIso: string, endIso: string) {
  if (startIso === endIso) return formatDate(startIso, 'MMM d, yyyy')
  const s = parseISO(startIso)
  const e = parseISO(endIso)
  return s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()
    ? `${format(s, 'MMM d')}–${format(e, 'd, yyyy')}`
    : `${format(s, 'MMM d')} – ${format(e, 'MMM d, yyyy')}`
}

export function LeavesPage() {
  const isDesktop = useIsDesktop()
  const balances = useLeaveBalances()
  const leaves = useLeaveRequests()
  const [open, setOpen] = useState(false)
  const [defaultType, setDefaultType] = useState<LeaveType>('vacation')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const balanceList = balances.data ?? []
  const leaveList = leaves.data ?? []

  const totalAvailable = useMemo(() => balanceList.reduce((s, b) => s + b.available, 0), [balanceList])
  const totalCredits = useMemo(() => balanceList.reduce((s, b) => s + b.total, 0), [balanceList])
  const totalUsed = useMemo(() => balanceList.reduce((s, b) => s + b.used, 0), [balanceList])

  const statusCounts = useMemo(() => {
    const map: Record<StatusFilter, number> = { all: leaveList.length, pending: 0, approved: 0, rejected: 0 }
    for (const l of leaveList) map[l.status] += 1
    return map
  }, [leaveList])

  const filteredLeaves = useMemo(
    () => (statusFilter === 'all' ? leaveList : leaveList.filter((l) => l.status === statusFilter)),
    [leaveList, statusFilter],
  )

  const openForType = (type: LeaveType) => {
    setDefaultType(type)
    setOpen(true)
  }

  if (isDesktop) {
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Time Off</p>
            <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">Leaves</h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Track annual leave credits and file time-off requests. Approved leaves sync automatically to payroll &amp; DTR.
            </p>
          </div>
          <Button size="sm" className="h-9.5 px-4 text-xs" onClick={() => openForType('vacation')}>
            <CalendarPlus className="size-4" /> File leave
          </Button>
        </div>

        {/* 4 Semantic Executive Leave Balance Cards (matching APAY Dashboard KPI style) */}
        <div className="grid grid-cols-4 gap-3.5">
          {balances.isLoading
            ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)
            : balanceList.map((b) => {
                const meta = leaveMeta[b.type]
                const Icon = meta.icon
                const pct = b.total > 0 ? Math.min(100, (b.available / b.total) * 100) : 0
                return (
                  <button
                    key={b.type}
                    type="button"
                    onClick={() => openForType(b.type)}
                    className="group card flex flex-col justify-between p-4.5 text-left transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('flex size-9 items-center justify-center rounded-xl', meta.tile)}>
                        <Icon className="size-4.5" />
                      </span>
                      <span className="rounded-full bg-bg px-2 py-0.5 text-[10.5px] font-bold text-muted tabular-nums">
                        {b.used} used
                      </span>
                    </div>

                    <div className="mt-3">
                      <p className="text-xs font-semibold text-muted">{b.label}</p>
                      <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-navy tabular-nums">
                        {b.available}{' '}
                        <span className="text-xs font-semibold text-muted">/ {b.total} days</span>
                      </p>
                    </div>

                    <div className={cn('mt-3 h-1.5 overflow-hidden rounded-full', meta.track)}>
                      <div className={cn('h-full rounded-full transition-all duration-700', meta.bar)} style={{ width: `${pct}%` }} />
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-muted">
                      <span>File {meta.shortLabel.toLowerCase()} leave</span>
                      <ArrowRight className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </div>
                  </button>
                )
              })}
        </div>

        {/* Single-Row Unified Toolbar (Status Filter Pills + Credits Summary) */}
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

          <div className="flex items-center gap-4 text-xs text-muted tabular-nums">
            <span>
              Available: <b className="font-bold text-navy">{totalAvailable}d</b> / {totalCredits}d
            </span>
            <span>
              Used: <b className="font-bold text-navy">{totalUsed}d</b>
            </span>
          </div>
        </div>

        {/* Zero-Clip Leave Requests Table */}
        <div className="card overflow-hidden">
          {leaves.isLoading ? (
            <div className="space-y-2.5 p-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-11 w-full" />
              ))}
            </div>
          ) : filteredLeaves.length === 0 ? (
            <div className="p-8 text-center">
              <EmptyState
                icon={CalendarDays}
                title={statusFilter === 'all' ? 'No leave requests yet' : `No ${statusFilter} leaves`}
                description={
                  statusFilter === 'all'
                    ? 'Click "File leave" above or pick any leave credit card to file time off.'
                    : 'Switch status filters to see your other leave requests.'
                }
              />
            </div>
          ) : (
            <table className="w-full table-fixed border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-bg/60 text-[10.5px] font-bold tracking-wider text-muted uppercase">
                  <th className="w-[20%] py-3 pr-3 pl-5">Leave Type</th>
                  <th className="w-[20%] px-3 py-3">Date Range</th>
                  <th className="w-[10%] px-3 py-3">Duration</th>
                  <th className="w-[30%] px-3 py-3">Reason</th>
                  <th className="w-[10%] px-3 py-3">Filed</th>
                  <th className="w-[10%] py-3 pr-5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredLeaves.map((l) => {
                  const meta = leaveMeta[l.type]
                  const Icon = meta.icon
                  return (
                    <tr key={l.id} className="transition hover:bg-primary-50/35">
                      <td className="py-3.5 pr-3 pl-5">
                        <div className="flex items-center gap-2.5">
                          <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', meta.tile)}>
                            <Icon className="size-4" />
                          </span>
                          <span className="truncate font-bold text-navy">{meta.label}</span>
                        </div>
                      </td>
                      <td className="truncate px-3 py-3.5 font-medium text-ink tabular-nums">
                        {formatLeaveRange(l.startDate, l.endDate)}
                      </td>
                      <td className="px-3 py-3.5 font-semibold text-navy tabular-nums">
                        {l.days} {l.days === 1 ? 'day' : 'days'}
                      </td>
                      <td className="truncate px-3 py-3.5 text-muted">{l.reason || '—'}</td>
                      <td className="px-3 py-3.5 text-xs text-muted tabular-nums">
                        {l.filedAt ? formatDate(l.filedAt, 'MMM d') : '—'}
                      </td>
                      <td className="py-3.5 pr-5 pl-3 text-right">
                        <StatusBadge status={l.status} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        <FileLeaveDialog open={open} onOpenChange={setOpen} defaultType={defaultType} balances={balanceList} />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">Leaves</h1>
          <p className="text-xs text-muted">Approved leaves sync automatically to payroll</p>
        </div>
        <Button size="sm" onClick={() => openForType('vacation')}>
          <CalendarPlus className="size-4" /> File leave
        </Button>
      </div>

      {/* Mobile: vertical stack (untouched); Laptop: Hero (left) beside 2x2 Leave Credits (right) */}
      <div className="space-y-4 sm:space-y-5 lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-5 lg:space-y-0">
        {/* Signature Deep Aznar Ocean Leave Credits Hero Card */}
        <div className="min-w-0 lg:col-span-5">
      {balances.isLoading ? (
        <Skeleton className="h-44 rounded-[26px] lg:h-full" />
      ) : (
        <section className="relative flex h-full flex-col justify-between overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift sm:p-6">
          <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
          <span
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-sky-300/20 blur-3xl"
          />
          <Palmtree aria-hidden className="pointer-events-none absolute top-5 right-4 size-24 text-white/[0.06]" />

          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] text-sky-100/90 uppercase">Available Credits</span>
              {statusCounts.pending > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-100 ring-1 ring-amber-300/30">
                  <span className="size-1.5 animate-pulse rounded-full bg-amber-300" />
                  {statusCounts.pending} pending
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-100 ring-1 ring-emerald-300/30">
                  All clear
                </span>
              )}
            </div>

            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[34px] leading-none font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
                {totalAvailable}
              </span>
              <span className="text-sm font-semibold text-sky-100/85">days available</span>
            </div>
            <p className="mt-1.5 text-xs text-sky-100/80 tabular-nums">
              {totalUsed} used of {totalCredits} total annual credits
            </p>

            {/* Frosted Quick Summary + File Leave Bar */}
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-white/12 p-3 ring-1 ring-white/20 backdrop-blur-md">
              <div className="flex items-center gap-4">
                {balanceList.slice(0, 2).map((b, i) => (
                  <div key={b.type} className="flex items-center gap-4">
                    {i > 0 && <span aria-hidden className="h-6 w-px bg-white/20" />}
                    <div>
                      <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">
                        {leaveMeta[b.type].shortLabel}
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-white tabular-nums sm:text-sm">
                        {b.available} / {b.total}d
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => openForType('vacation')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#06223d] shadow-xs transition hover:scale-105"
              >
                <CalendarPlus className="size-3.5 text-[#0b4a7d]" /> File
              </button>
            </div>
          </div>
        </section>
      )}
        </div>

      {/* Interactive 2x2 Leave Credit Cards (Tap any card to file that leave type) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:col-span-7 lg:gap-4">
        {balances.isLoading
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)
          : balanceList.map((b) => {
              const meta = leaveMeta[b.type]
              const Icon = meta.icon
              const pct = b.total > 0 ? Math.min(100, (b.available / b.total) * 100) : 0
              return (
                <button
                  key={b.type}
                  type="button"
                  onClick={() => openForType(b.type)}
                  className="card card-hover group flex flex-col justify-between rounded-2xl p-3.5 text-left transition active:scale-[0.985] sm:p-4.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('flex size-9 items-center justify-center rounded-xl', meta.tile)}>
                      <Icon className="size-4.5" />
                    </span>
                    <span className="text-[10.5px] font-semibold text-muted tabular-nums">
                      {b.used} used
                    </span>
                  </div>

                  <div className="mt-3">
                    <p className="truncate text-xs font-semibold text-muted">{b.label}</p>
                    <p className="mt-0.5 text-xl font-extrabold tracking-tight text-navy tabular-nums sm:text-2xl">
                      {b.available}{' '}
                      <span className="text-xs font-semibold text-muted">/ {b.total}d</span>
                    </p>
                  </div>

                  <div className={cn('mt-3 h-1.5 overflow-hidden rounded-full', meta.track)}>
                    <div
                      className={cn('h-full rounded-full transition-all duration-700', meta.bar)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              )
            })}
      </div>
      </div>

      {/* Filterable Leave History Section */}
      <section className="space-y-2.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-2 px-0.5 lg:justify-start">
            <h2 className="text-[15px] font-extrabold tracking-tight text-navy lg:text-base">My Leave Requests</h2>
            <span className="text-xs font-semibold text-muted tabular-nums">{filteredLeaves.length} total</span>
          </div>

          {/* Status Filter Pills */}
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
        </div>

        <Card className="divide-y divide-line overflow-hidden rounded-2xl">
          {leaves.isLoading ? (
            Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="p-4">
                <Skeleton className="h-14 rounded-xl" />
              </div>
            ))
          ) : filteredLeaves.length === 0 ? (
            <div className="p-6 text-center">
              <EmptyState
                icon={CalendarDays}
                title={statusFilter === 'all' ? 'No leave requests yet' : `No ${statusFilter} leaves`}
                description={
                  statusFilter === 'all'
                    ? 'Tap "File leave" above whenever you need time off.'
                    : 'Switch filters to view your other leave filings.'
                }
              />
            </div>
          ) : (
            filteredLeaves.map((l) => {
              const meta = leaveMeta[l.type]
              const Icon = meta.icon
              const startObj = parseISO(l.startDate)
              return (
                <div key={l.id} className="flex items-start gap-3 px-3.5 py-3.5 sm:gap-4 sm:px-5 sm:py-4">
                  {/* Compact Date Tile */}
                  <div className={cn('flex w-11 shrink-0 flex-col items-center justify-center rounded-xl py-1.5 text-center', meta.tile)}>
                    <span className="text-[9.5px] leading-none font-bold uppercase tracking-wider opacity-85">
                      {format(startObj, 'MMM')}
                    </span>
                    <span className="mt-0.5 text-[15px] leading-none font-extrabold tabular-nums">
                      {format(startObj, 'd')}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[14px] font-bold text-navy sm:text-[15px]">
                          <Icon className="size-3.5 shrink-0 opacity-75" />
                          <span className="truncate">{meta.label}</span>
                        </p>
                        <p className="mt-0.5 text-[11.5px] font-medium text-muted">
                          {formatLeaveRange(l.startDate, l.endDate)} ·{' '}
                          <span className="font-semibold text-ink">
                            {l.days} {l.days === 1 ? 'day' : 'days'}
                          </span>
                        </p>
                      </div>
                      <StatusBadge status={l.status} />
                    </div>

                    {l.reason && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">{l.reason}</p>}
                  </div>
                </div>
              )
            })
          )}
        </Card>
      </section>

      <FileLeaveDialog open={open} onOpenChange={setOpen} defaultType={defaultType} balances={balanceList} />
    </div>
  )
}

function FileLeaveDialog({
  open,
  onOpenChange,
  defaultType,
  balances,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  defaultType: LeaveType
  balances: LeaveBalance[]
}) {
  const fileLeave = useFileLeave()
  const today = format(new Date(), 'yyyy-MM-dd')
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: defaultType, startDate: today, endDate: today, reason: '' },
  })

  useEffect(() => {
    if (open) {
      setValue('type', defaultType)
      fileLeave.reset()
    }
  }, [open, defaultType, setValue])

  const selectedType = watch('type')
  const startDate = watch('startDate')
  const endDate = watch('endDate')

  const dayCount = useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) return null
    return differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1
  }, [startDate, endDate])

  const balanceMap = useMemo(() => {
    const m: Partial<Record<LeaveType, LeaveBalance>> = {}
    for (const b of balances) m[b.type] = b
    return m
  }, [balances])

  const onSubmit = handleSubmit(async (values) => {
    await fileLeave.mutateAsync(values)
    reset({ type: defaultType, startDate: today, endDate: today, reason: '' })
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="File a leave" description="Your manager will be notified right away.">
      <form onSubmit={onSubmit} className="space-y-4">
        {/* Visual 2x2 Leave Type Picker with Live Balances */}
        <Field label="Leave type" error={errors.type?.message}>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(leaveMeta) as LeaveType[]).map((type) => {
              const meta = leaveMeta[type]
              const Icon = meta.icon
              const bal = balanceMap[type]
              const active = selectedType === type
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setValue('type', type, { shouldValidate: true })}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition active:scale-[0.98]',
                    active ? meta.activeRing : 'border-line bg-surface text-ink hover:border-primary/35',
                  )}
                >
                  <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', meta.tile)}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-navy">{meta.shortLabel}</p>
                    <p className="truncate text-[10.5px] font-medium text-muted tabular-nums">
                      {bal ? `${bal.available}d left` : 'Select'}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="From" error={errors.startDate?.message}>
            <Input type="date" {...register('startDate')} />
          </Field>
          <Field label="To" error={errors.endDate?.message}>
            <Input type="date" {...register('endDate')} />
          </Field>
        </div>

        {dayCount !== null && (
          <div className="flex items-center justify-between rounded-xl bg-bg px-3.5 py-2 text-xs">
            <span className="font-medium text-muted">Duration</span>
            <span className="font-extrabold text-navy tabular-nums">
              {dayCount} {dayCount === 1 ? 'day' : 'days'}
            </span>
          </div>
        )}

        <Field label="Reason" error={errors.reason?.message}>
          <Textarea placeholder="e.g. Family trip or medical check-up" {...register('reason')} />
        </Field>

        {fileLeave.isError && (
          <p className="rounded-xl bg-danger-50 px-3 py-2 text-xs font-semibold text-danger">
            {(fileLeave.error as Error)?.message ?? 'Could not submit leave request.'}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={fileLeave.isPending}>
          {fileLeave.isPending ? 'Submitting…' : 'Submit leave request'}
        </Button>
      </form>
    </Dialog>
  )
}
