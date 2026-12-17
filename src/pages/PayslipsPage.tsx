import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  LayoutGrid,
  List,
  ReceiptText,
  Search,
  SearchX,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { buttonVariants } from '@/components/ui/Button'
import { EmptyState, Skeleton } from '@/components/ui/Misc'
import { usePayslips } from '@/services/queries'
import type { Payslip } from '@/services/types'
import { formatDate, formatPeriod, formatPeso } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

const PAGE_SIZE = 10

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

/** Short mobile-friendly cut-off label: "Dec 1–15, 2026" (prevents awkward 3-line wrapping on phones). */
function shortRange(startIso: string, endIso: string) {
  const s = parseISO(startIso)
  const e = parseISO(endIso)
  return s.getMonth() === e.getMonth()
    ? `${format(s, 'MMM d')}–${format(e, 'd, yyyy')}`
    : `${format(s, 'MMM d')}–${format(e, 'MMM d, yyyy')}`
}

/** Every way someone might type a payslip's dates: "September", "sep 30", "2026-09-30", "09/30/2026"… */
function searchText(p: Payslip) {
  const dates = [p.periodStart, p.periodEnd, p.payDate].map((d) => parseISO(d))
  return [
    formatPeriod(p.periodStart, p.periodEnd),
    shortRange(p.periodStart, p.periodEnd),
    ...dates.flatMap((d) => [format(d, 'MMMM d yyyy'), format(d, 'MMM d yyyy'), format(d, 'yyyy-MM-dd'), format(d, 'MM/dd/yyyy')]),
  ]
    .join(' ')
    .toLowerCase()
    .replace(/,/g, '')
}

export function PayslipsPage() {
  const isDesktop = useIsDesktop()
  const { data, isLoading } = usePayslips()
  const [query, setQuery] = useState('')
  const [year, setYear] = useState('all')
  const [page, setPage] = useState(1)
  const [hideAmounts, setHideAmounts] = useState(false)
  const [desktopView, setDesktopView] = useState<'table' | 'cards'>('table')

  const latest = data?.[0]
  const years = useMemo(() => [...new Set(data?.map((p) => p.periodEnd.slice(0, 4)))].sort().reverse(), [data])

  const filtered = useMemo(() => {
    const terms = query.toLowerCase().replace(/,/g, '').split(/\s+/).filter(Boolean)
    return (data ?? []).filter((p) => {
      if (year !== 'all' && !p.periodEnd.startsWith(year)) return false
      const text = searchText(p)
      return terms.every((t) => text.includes(t))
    })
  }, [data, query, year])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  // Summary follows the year filter; "All" shows current year to date.
  const summaryYear = year === 'all' ? String(new Date().getFullYear()) : year
  const yearSlips = useMemo(
    () => (data ?? []).filter((p) => p.periodEnd.startsWith(summaryYear)),
    [data, summaryYear],
  )
  const yearNet = useMemo(() => yearSlips.reduce((sum, p) => sum + Number(p.net), 0), [yearSlips])
  const avgNet = yearSlips.length > 0 ? yearNet / yearSlips.length : 0

  const mask = (amount: string | number) => (hideAmounts ? '₱ ••••••' : formatPeso(amount))

  const updateQuery = (q: string) => {
    setQuery(q)
    setPage(1)
  }
  const updateYear = (y: string) => {
    setYear(y)
    setPage(1)
  }

  if (isDesktop) {
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Payroll</p>
            <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">Payslips</h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Your semi-monthly payroll statements released through APAY. Click any cut-off to inspect or save as PDF.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHideAmounts((v) => !v)}
              aria-pressed={hideAmounts}
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary"
            >
              {hideAmounts ? <Eye className="size-3.5 text-primary" /> : <EyeOff className="size-3.5 text-muted" />}
              <span>{hideAmounts ? 'Show amounts' : 'Hide amounts'}</span>
            </button>
            {latest && (
              <Link to={`/app/payslips/${latest.id}`} className={cn(buttonVariants({ size: 'sm' }), 'h-9.5 px-4 text-xs')}>
                <FileText className="size-3.5" /> Open latest payslip
              </Link>
            )}
          </div>
        </div>

        {/* 4-Stat Hairline KPI Strip (matching APAY Payslips) */}
        <div className="card grid grid-cols-4 divide-x divide-line overflow-hidden">
          <div className="px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <ReceiptText className="size-3.5 text-primary" /> Payslips
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">
              {filtered.length}
              {(year !== 'all' || query.trim()) && (
                <span className="ml-1 text-xs font-medium text-muted">of {data?.length ?? 0}</span>
              )}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <TrendingUp className="size-3.5 text-success" />
              {summaryYear} {summaryYear === String(new Date().getFullYear()) ? 'YTD Net' : 'Total Net'}
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">{mask(yearNet)}</p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">Avg / cut-off ({yearSlips.length})</p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">
              {yearSlips.length > 0 ? mask(Math.round(avgNet)) : '—'}
            </p>
          </div>
          <div className="bg-primary-50/45 px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-primary uppercase">
              <Wallet className="size-3.5" /> Latest net pay
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-primary tabular-nums">
              {latest ? mask(latest.net) : '—'}
            </p>
          </div>
        </div>

        {/* Single-Row Unified Toolbar (Year Tabs + Table/Cards + Search) */}
        <div className="card flex items-center justify-between gap-3 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-bg/60 p-0.5">
            <button
              type="button"
              onClick={() => updateYear('all')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition',
                year === 'all' ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
              )}
            >
              <span>All years</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums',
                  year === 'all' ? 'bg-primary-50 text-primary' : 'bg-surface text-muted',
                )}
              >
                {data?.length ?? 0}
              </span>
            </button>
            {years.map((y) => {
              const count = data?.filter((p) => p.periodEnd.startsWith(y)).length ?? 0
              const active = year === y
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => updateYear(y)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition',
                    active ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                  )}
                >
                  <span>{y}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums',
                      active ? 'bg-primary-50 text-primary' : 'bg-surface text-muted',
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex h-9 items-center rounded-xl border border-line bg-bg/60 p-0.5">
              <button
                type="button"
                onClick={() => setDesktopView('table')}
                aria-pressed={desktopView === 'table'}
                className={cn(
                  'inline-flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition',
                  desktopView === 'table' ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                )}
              >
                <List className="size-3.5" /> Table
              </button>
              <button
                type="button"
                onClick={() => setDesktopView('cards')}
                aria-pressed={desktopView === 'cards'}
                className={cn(
                  'inline-flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition',
                  desktopView === 'cards' ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                )}
              >
                <LayoutGrid className="size-3.5" /> Cards
              </button>
            </div>

            <div className="relative w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => updateQuery(e.target.value)}
                placeholder="Search month or pay date…"
                className="h-9 w-full rounded-xl border border-line bg-surface pr-7 pl-8.5 text-xs text-ink outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => updateQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-muted hover:text-navy"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Content: Skeleton / Empty / Table / Cards */}
        {isLoading ? (
          <div className="card space-y-2.5 p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="card p-8 text-center">
            <EmptyState icon={SearchX} title="No payslips found" description="Try a different month, date, or year filter." />
          </div>
        ) : desktopView === 'table' ? (
          <div className="card overflow-hidden">
            <table className="w-full table-fixed border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-bg/60 text-[10.5px] font-bold tracking-wider text-muted uppercase">
                  <th className="w-[28%] py-3 pr-3 pl-5">Pay Period</th>
                  <th className="w-[15%] px-3 py-3">Pay Date</th>
                  <th className="w-[15%] px-3 py-3 text-right">Gross Pay</th>
                  <th className="w-[15%] px-3 py-3 text-right">Deductions</th>
                  <th className="w-[15%] px-3 py-3 text-right">Net Pay</th>
                  <th className="w-[12%] py-3 pr-5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => {
                  const isLatest = p.id === latest?.id
                  return (
                    <tr key={p.id} className="group transition hover:bg-primary-50/35">
                      <td className="py-3.5 pr-3 pl-5">
                        <Link to={`/app/payslips/${p.id}`} className="flex items-center gap-2 font-bold text-navy group-hover:text-primary">
                          <span className="truncate">{formatPeriod(p.periodStart, p.periodEnd)}</span>
                          {isLatest && (
                            <span className="shrink-0 rounded-full bg-success-50 px-2 py-0.25 text-[10px] font-bold text-success">
                              Latest
                            </span>
                          )}
                        </Link>
                      </td>
                      <td className="px-3 py-3.5 text-muted tabular-nums">{formatDate(p.payDate, 'MMM d, yyyy')}</td>
                      <td className="px-3 py-3.5 text-right text-ink tabular-nums">{mask(p.gross)}</td>
                      <td className="px-3 py-3.5 text-right text-muted tabular-nums">{mask(p.totalDeductions)}</td>
                      <td className="px-3 py-3.5 text-right font-extrabold text-navy tabular-nums">{mask(p.net)}</td>
                      <td className="py-3.5 pr-5 pl-3 text-right">
                        <Link
                          to={`/app/payslips/${p.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-bg/50 px-2.5 py-1 text-[11px] font-semibold text-navy transition group-hover:border-primary/40 group-hover:bg-primary-50 group-hover:text-primary"
                        >
                          View <ArrowRight className="size-3" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3.5 xl:grid-cols-4">
            {rows.map((p) => {
              const isLatest = p.id === latest?.id
              return (
                <Link
                  key={p.id}
                  to={`/app/payslips/${p.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-extrabold text-navy group-hover:text-primary">
                          {shortRange(p.periodStart, p.periodEnd)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">Paid {formatDate(p.payDate, 'MMM d, yyyy')}</p>
                      </div>
                      {isLatest ? (
                        <span className="shrink-0 rounded-full bg-success-50 px-2 py-0.5 text-[10px] font-bold text-success">
                          Latest
                        </span>
                      ) : (
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-bg text-muted transition group-hover:bg-primary-50 group-hover:text-primary">
                          <Eye className="size-3.5" />
                        </span>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-2 divide-x divide-line border-t border-line pt-2.5">
                      <div className="pr-2.5">
                        <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Gross</p>
                        <p className="mt-0.5 truncate text-xs font-semibold text-ink tabular-nums">{mask(p.gross)}</p>
                      </div>
                      <div className="pl-2.5">
                        <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Deductions</p>
                        <p className="mt-0.5 truncate text-xs font-semibold text-muted tabular-nums">{mask(p.totalDeductions)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-primary-50/60 px-3 py-2 transition group-hover:bg-primary-50">
                    <span className="text-[11px] font-semibold text-muted">Net pay</span>
                    <span className="text-sm font-extrabold tracking-tight text-primary tabular-nums">{mask(p.net)}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        {!isLoading && filtered.length > 0 && (
          <Pagination page={current} pageCount={pageCount} total={filtered.length} onChange={setPage} />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Header + Privacy Toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">Payslips</h1>
          <p className="text-xs text-muted">Semi-monthly payroll released via APAY</p>
        </div>

        <button
          type="button"
          onClick={() => setHideAmounts((v) => !v)}
          aria-pressed={hideAmounts}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-bold text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary"
        >
          {hideAmounts ? <Eye className="size-3.5 text-primary" /> : <EyeOff className="size-3.5 text-muted" />}
          <span>{hideAmounts ? 'Show' : 'Hide'}</span>
        </button>
      </div>

      {/* Mobile: vertical stack (untouched); Laptop: sticky Wallet + YTD left column, History right column */}
      <div className="space-y-4 sm:space-y-5 lg:grid lg:grid-cols-[minmax(0,410px)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-4 lg:sticky lg:top-24">
          {/* Signature Deep Aznar Ocean Wallet Hero Card */}
      {isLoading ? (
        <Skeleton className="h-48 rounded-[26px]" />
      ) : (
        <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift sm:p-6">
          <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
          <span
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-sky-300/20 blur-3xl"
          />
          <Wallet aria-hidden className="pointer-events-none absolute top-6 right-4 size-24 text-white/[0.06]" />

          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] text-sky-100/90 uppercase">Latest Net Pay</span>
              {latest && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ring-1 backdrop-blur-xs',
                    latest.status === 'released'
                      ? 'bg-emerald-400/20 text-emerald-100 ring-emerald-300/30'
                      : 'bg-amber-400/20 text-amber-100 ring-amber-300/30',
                  )}
                >
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      latest.status === 'released' ? 'bg-emerald-300' : 'bg-amber-300',
                    )}
                  />
                  {latest.status === 'released' ? 'Released' : 'Processing'}
                </span>
              )}
            </div>

            <p className="mt-2 text-[32px] leading-none font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
              {latest ? mask(latest.net) : '—'}
            </p>
            <p className="mt-1.5 text-xs font-medium text-sky-100/85">
              {latest ? formatPeriod(latest.periodStart, latest.periodEnd) : 'No payslips released yet'}
            </p>

            {/* Frosted Gross / Deductions + Quick Open Bar */}
            {latest && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/12 p-3 ring-1 ring-white/20 backdrop-blur-md">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">Gross</p>
                    <p className="mt-0.5 text-xs font-extrabold text-white tabular-nums sm:text-sm">{mask(latest.gross)}</p>
                  </div>
                  <span aria-hidden className="h-6 w-px bg-white/20" />
                  <div>
                    <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">Deductions</p>
                    <p className="mt-0.5 text-xs font-extrabold text-white tabular-nums sm:text-sm">
                      {mask(latest.totalDeductions)}
                    </p>
                  </div>
                </div>

                <Link
                  to={`/app/payslips/${latest.id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#06223d] shadow-xs transition hover:scale-105"
                >
                  View slip <ArrowRight className="size-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Compact 2-Column Year Summary Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
        <Card className="flex items-center gap-3 rounded-2xl p-3.5 sm:p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success">
            <TrendingUp className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold text-muted">
              {summaryYear} {summaryYear === String(new Date().getFullYear()) ? 'YTD Net' : 'Total Net'}
            </p>
            <p className="mt-0.5 truncate text-[15px] font-extrabold text-navy tabular-nums sm:text-lg">
              {mask(yearNet)}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3 rounded-2xl p-3.5 sm:p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <ReceiptText className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold text-muted">
              Avg / cut-off ({yearSlips.length})
            </p>
            <p className="mt-0.5 truncate text-[15px] font-extrabold text-navy tabular-nums sm:text-lg">
              {yearSlips.length > 0 ? mask(Math.round(avgNet)) : '—'}
            </p>
          </div>
        </Card>
      </div>
        </div>

        <div className="min-w-0 space-y-4">
      {/* Modern Year Filter Pills + Clean Search Input */}
      <div className="space-y-2.5">
        {years.length > 0 && (
          <div className="no-scrollbar -mx-3.5 flex items-center gap-1.5 overflow-x-auto px-3.5 py-0.5 sm:mx-0 sm:px-0">
            <button
              type="button"
              onClick={() => updateYear('all')}
              className={cn(
                'inline-flex h-8 shrink-0 items-center rounded-full px-3.5 text-xs font-bold transition',
                year === 'all'
                  ? 'bg-navy text-surface shadow-2xs'
                  : 'border border-line bg-surface text-muted hover:border-primary/35 hover:text-navy',
              )}
            >
              All years ({data?.length ?? 0})
            </button>
            {years.map((y) => {
              const count = data?.filter((p) => p.periodEnd.startsWith(y)).length ?? 0
              const active = year === y
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => updateYear(y)}
                  className={cn(
                    'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition',
                    active
                      ? 'bg-navy text-surface shadow-2xs'
                      : 'border border-line bg-surface text-muted hover:border-primary/35 hover:text-navy',
                  )}
                >
                  <span>{y}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.25 text-[10px] tabular-nums',
                      active ? 'bg-surface/20 text-surface' : 'bg-bg text-muted',
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <label className="relative block">
          <span className="sr-only">Search payslips by date</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => updateQuery(e.target.value)}
            placeholder="Search month or date (e.g. Sep, Dec 15)…"
            className="h-10 w-full rounded-xl border border-line bg-surface pr-9 pl-10 text-xs text-ink shadow-2xs outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => updateQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-primary-50 hover:text-primary"
            >
              <X className="size-3.5" />
            </button>
          )}
        </label>
      </div>

      {/* Crisp Mobile-First Payslip History List */}
      <Card className="divide-y divide-line overflow-hidden rounded-2xl">
        {isLoading ? (
          Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="p-4">
              <Skeleton className="h-12 rounded-xl" />
            </div>
          ))
        ) : rows.length === 0 ? (
          <EmptyState icon={SearchX} title="No payslips found" description="Try a different month, date, or year." />
        ) : (
          rows.map((p) => {
            const payDateObj = parseISO(p.payDate)
            const isLatest = p.id === latest?.id
            return (
              <Link
                key={p.id}
                to={`/app/payslips/${p.id}`}
                className="group flex items-center gap-3 px-3.5 py-3.5 transition hover:bg-bg/70 active:bg-bg sm:gap-4 sm:px-5 sm:py-4"
              >
                {/* Compact Calendar Date Tile */}
                <div
                  className={cn(
                    'flex w-11 shrink-0 flex-col items-center justify-center rounded-xl py-1.5 text-center',
                    isLatest ? 'bg-primary text-white' : 'bg-primary-50 text-primary',
                  )}
                >
                  <span className="text-[9.5px] leading-none font-bold uppercase tracking-wider opacity-85">
                    {format(payDateObj, 'MMM')}
                  </span>
                  <span className="mt-0.5 text-[15px] leading-none font-extrabold tabular-nums">
                    {format(payDateObj, 'd')}
                  </span>
                </div>

                {/* Single-line Period + Compact Gross/Ded Metadata */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[14px] font-bold text-navy group-hover:text-primary sm:text-[15px]">
                      {shortRange(p.periodStart, p.periodEnd)}
                    </p>
                    {isLatest && (
                      <span className="shrink-0 rounded-full bg-success-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-success uppercase">
                        Latest
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted tabular-nums">
                    Gross {mask(p.gross)} · Ded {mask(p.totalDeductions)}
                  </p>
                </div>

                {/* Right-Aligned Net Pay + Chevron */}
                <div className="shrink-0 text-right">
                  <p className="text-[14.5px] font-extrabold text-navy tabular-nums sm:text-base">{mask(p.net)}</p>
                  <p className="text-[10.5px] font-medium text-muted">Net pay</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted/70 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            )
          })
        )}
      </Card>

      {!isLoading && filtered.length > 0 && <Pagination page={current} pageCount={pageCount} total={filtered.length} onChange={setPage} />}
        </div>
      </div>
    </div>
  )
}

/** Page numbers with ellipses: 1 … 4 5 6 … 10 */
function pageList(page: number, count: number): (number | '…')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const middle = [page - 1, page, page + 1].filter((p) => p > 1 && p < count)
  return [1, ...(middle[0] > 2 ? ['…' as const] : []), ...middle, ...(middle[middle.length - 1] < count - 1 ? ['…' as const] : []), count]
}

function Pagination({ page, pageCount, total, onChange }: { page: number; pageCount: number; total: number; onChange: (page: number) => void }) {
  const from = (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)
  const go = (p: number) => {
    onChange(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const arrow =
    'flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-ink transition hover:border-primary/40 hover:text-primary disabled:pointer-events-none disabled:opacity-40'

  return (
    <div className="mt-2 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-xs text-muted sm:text-sm">
        Showing <b className="text-navy">{from}</b>–<b className="text-navy">{to}</b> of <b className="text-navy">{total}</b> payslips
      </p>
      {pageCount > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1.5">
          <button type="button" className={arrow} onClick={() => go(page - 1)} disabled={page === 1} aria-label="Previous page">
            <ChevronLeft className="size-4" />
          </button>
          {pageList(page, pageCount).map((p, i) =>
            p === '…' ? (
              <span key={`gap${i}`} className="px-1 text-sm text-muted">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => go(p)}
                aria-current={p === page ? 'page' : undefined}
                className={cn(
                  'size-9 rounded-xl text-sm font-semibold transition',
                  p === page
                    ? 'bg-primary text-white shadow-xs'
                    : 'border border-line bg-surface text-ink hover:border-primary/40 hover:text-primary',
                )}
              >
                {p}
              </button>
            ),
          )}
          <button type="button" className={arrow} onClick={() => go(page + 1)} disabled={page === pageCount} aria-label="Next page">
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}
    </div>
  )
}
