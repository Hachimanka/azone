import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Coins,
  Eye,
  EyeOff,
  HandCoins,
  Landmark,
  Shield,
  Wallet,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, Skeleton } from '@/components/ui/Misc'
import { useLoans } from '@/services/queries'
import type { Loan } from '@/services/types'
import { formatDate, formatPeso } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

type LoanFilter = 'all' | 'active' | 'closed'

const loanTypeStyle: Record<Loan['loanType'], { icon: typeof Landmark; tile: string; bar: string }> = {
  sss: { icon: Shield, tile: 'bg-primary-50 text-primary', bar: 'bg-primary' },
  pagibig: { icon: Landmark, tile: 'bg-violet-50 text-violet', bar: 'bg-violet' },
  company: { icon: Building2, tile: 'bg-success-50 text-success', bar: 'bg-success' },
  cash_advance: { icon: HandCoins, tile: 'bg-warning-50 text-warning', bar: 'bg-warning' },
  other: { icon: Coins, tile: 'bg-primary-50 text-primary', bar: 'bg-primary' },
}

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

/** Read-only view of the employee's loans and the payments taken from released payslips (checklist #78). */
export function LoansPage() {
  const isDesktop = useIsDesktop()
  const { data, isLoading } = useLoans()
  const [filter, setFilter] = useState<LoanFilter>('all')
  const [hideAmounts, setHideAmounts] = useState(false)

  const list = data ?? []
  const active = useMemo(() => list.filter((l) => l.active), [list])
  const closed = useMemo(() => list.filter((l) => !l.active), [list])

  const outstanding = useMemo(() => active.reduce((s, l) => s + Number(l.balance ?? 0), 0), [active])
  const perCutoff = useMemo(() => active.reduce((s, l) => s + Number(l.amortization), 0), [active])
  const totalPaidAll = useMemo(() => list.reduce((s, l) => s + Number(l.totalPaid ?? 0), 0), [list])

  const filtered = useMemo(() => {
    if (filter === 'active') return active
    if (filter === 'closed') return closed
    return list
  }, [list, active, closed, filter])

  const mask = (amount: string | number) => (hideAmounts ? '₱ ••••••' : formatPeso(amount))

  if (isDesktop) {
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Benefits &amp; Payroll</p>
            <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">My Loans</h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Active and paid SSS, Pag-IBIG, and company loans tracked against your released payslips.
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
            <Link
              to="/app/requests"
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary"
            >
              Loan inquiry <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* 4-Stat Hairline KPI Strip */}
        <div className="card grid grid-cols-4 divide-x divide-line overflow-hidden">
          <div className="bg-primary-50/45 px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-primary uppercase">
              <Wallet className="size-3.5" /> Outstanding balance
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-primary tabular-nums">
              {data ? mask(outstanding.toFixed(2)) : '—'}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">Active loans</p>
            <p className="mt-1 flex items-baseline gap-2 text-lg font-extrabold tracking-tight text-navy tabular-nums">
              <span>{active.length}</span>
              <span className="text-xs font-medium text-muted">of {list.length} total</span>
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">Per cut-off</p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">
              {data ? mask(perCutoff.toFixed(2)) : '—'}
            </p>
          </div>
          <div className="bg-success-50/30 px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-success uppercase">
              <CheckCircle2 className="size-3.5" /> Total paid
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-success tabular-nums">
              {data ? mask(totalPaidAll.toFixed(2)) : '—'}
            </p>
          </div>
        </div>

        {/* Unified Filter Toolbar */}
        {!isLoading && list.length > 0 && (
          <div className="card flex items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="flex items-center gap-1 rounded-xl border border-line bg-bg/60 p-0.5">
              {(
                [
                  ['all', 'All loans', list.length],
                  ['active', 'Active', active.length],
                  ['closed', 'Paid off', closed.length],
                ] as const
              ).map(([id, label, count]) => {
                const isSelected = filter === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFilter(id)}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition',
                      isSelected ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                    )}
                  >
                    <span>{label}</span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums',
                        isSelected ? 'bg-primary-50 text-primary' : 'bg-surface text-muted',
                      )}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-muted">Deducted automatically every semi-monthly payroll</p>
          </div>
        )}

        {/* Loan Cards Grid (2-Column Executive Layout) */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-8 text-center">
            <EmptyState
              icon={Landmark}
              title={list.length === 0 ? 'No loans' : `No ${filter} loans`}
              description={
                list.length === 0
                  ? 'SSS, Pag-IBIG and company loans deducted from your pay will show here.'
                  : 'Switch filters above to view your other loan records.'
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 items-start gap-4">
            {filtered.map((l) => (
              <LoanCard key={l.id} loan={l} mask={mask} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Header + Privacy Toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">My Loans</h1>
          <p className="text-xs text-muted">Balances &amp; deductions from released payslips</p>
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

      {/* Mobile: vertical stack (untouched); Laptop: sticky Hero on left, Filter & Loan Cards on right */}
      <div className="space-y-4 sm:space-y-5 lg:grid lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="min-w-0 lg:sticky lg:top-24">
      {/* Signature Deep Aznar Ocean Loans Hero Card */}
      {isLoading ? (
        <Skeleton className="h-44 rounded-[26px]" />
      ) : (
        <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift sm:p-6">
          <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
          <span
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-sky-300/20 blur-3xl"
          />
          <Wallet aria-hidden className="pointer-events-none absolute top-5 right-4 size-24 text-white/[0.06]" />

          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] text-sky-100/90 uppercase">Outstanding Balance</span>
              {active.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-100 ring-1 ring-amber-300/30">
                  <span className="size-1.5 rounded-full bg-amber-300" />
                  {active.length} active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-100 ring-1 ring-emerald-300/30">
                  <CheckCircle2 className="size-3" /> No active loans
                </span>
              )}
            </div>

            <p className="mt-2 text-[32px] leading-none font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
              {data ? mask(outstanding.toFixed(2)) : '—'}
            </p>
            <p className="mt-1.5 text-xs text-sky-100/80">
              {active.length > 0 ? 'Deducted automatically every semi-monthly payroll' : 'All clear — no active payroll deductions'}
            </p>

            {/* Frosted Breakdown + HR Correction Link */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/12 p-3 ring-1 ring-white/20 backdrop-blur-md">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">Per cut-off</p>
                  <p className="mt-0.5 text-xs font-extrabold text-white tabular-nums sm:text-sm">
                    {data ? mask(perCutoff.toFixed(2)) : '—'}
                  </p>
                </div>
                <span aria-hidden className="h-6 w-px bg-white/20" />
                <div>
                  <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">Total paid</p>
                  <p className="mt-0.5 text-xs font-extrabold text-white tabular-nums sm:text-sm">
                    {data ? mask(totalPaidAll.toFixed(2)) : '—'}
                  </p>
                </div>
              </div>

              <Link
                to="/app/requests"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#06223d] shadow-xs transition hover:scale-105"
              >
                Ask HR <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </section>
      )}
        </div>

        <div className="min-w-0 space-y-4">
      {/* Filter Pills */}
      {!isLoading && list.length > 0 && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                ['all', 'All', list.length],
                ['active', 'Active', active.length],
                ['closed', 'Paid', closed.length],
              ] as const
            ).map(([id, label, count]) => {
              const isSelected = filter === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition',
                    isSelected
                      ? 'bg-navy text-surface shadow-2xs'
                      : 'border border-line bg-surface text-muted hover:border-primary/35 hover:text-navy',
                  )}
                >
                  <span>{label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.25 text-[10px] tabular-nums',
                      isSelected ? 'bg-surface/20 text-surface' : 'bg-bg text-muted',
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Loan Cards */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="rounded-2xl p-6 text-center">
          <EmptyState
            icon={Landmark}
            title={list.length === 0 ? 'No loans' : `No ${filter} loans`}
            description={
              list.length === 0
                ? 'SSS, Pag-IBIG and company loans deducted from your pay will show here.'
                : 'Switch filters above to view your other loan records.'
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((l) => (
            <LoanCard key={l.id} loan={l} mask={mask} />
          ))}
        </div>
      )}
        </div>
      </div>
    </div>
  )
}

function LoanCard({ loan: l, mask }: { loan: Loan; mask: (amount: string | number) => string }) {
  const [open, setOpen] = useState(l.active)
  const principal = Number(l.principal ?? 0)
  const paidPct = principal > 0 ? Math.min(100, Math.round((Number(l.totalPaid) / principal) * 100)) : null
  const style = loanTypeStyle[l.loanType] ?? loanTypeStyle.other
  const Icon = style.icon

  return (
    <Card className="overflow-hidden rounded-2xl">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-bg/50 sm:gap-4 sm:p-5"
      >
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            l.active ? style.tile : 'bg-success-50 text-success',
          )}
        >
          <Icon className="size-4.5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-[14.5px] font-bold text-navy sm:text-[15px]">{l.name}</p>
            <Badge size="sm" tone={l.active ? 'primary' : 'success'} className="normal-case">
              {l.active ? l.typeLabel : 'Paid'}
            </Badge>
          </div>
          <p className="mt-0.5 truncate text-[11.5px] text-muted tabular-nums">
            {mask(l.amortization)} / cut-off{l.startDate ? ` · Since ${formatDate(l.startDate, 'MMM yyyy')}` : ''}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[10.5px] font-medium text-muted">Balance</p>
          <p className="text-[14.5px] font-extrabold text-navy tabular-nums sm:text-base">
            {l.balance != null ? mask(l.balance) : '—'}
          </p>
        </div>
        <ChevronDown className={cn('size-4.5 shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="border-t border-line bg-bg/30 px-4 pt-4 pb-4.5 sm:px-5 sm:pb-5">
          {/* 3-Column Metrics */}
          <dl className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-surface p-2.5 ring-1 ring-line/70">
              <dt className="text-[10.5px] font-medium text-muted">Principal</dt>
              <dd className="mt-0.5 truncate text-xs font-extrabold text-navy tabular-nums sm:text-sm">
                {l.principal ? mask(l.principal) : '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-surface p-2.5 ring-1 ring-line/70">
              <dt className="text-[10.5px] font-medium text-muted">Paid so far</dt>
              <dd className="mt-0.5 truncate text-xs font-extrabold text-success tabular-nums sm:text-sm">
                {mask(l.totalPaid)}
              </dd>
            </div>
            <div className="rounded-xl bg-surface p-2.5 ring-1 ring-line/70">
              <dt className="text-[10.5px] font-medium text-muted">Balance</dt>
              <dd className="mt-0.5 truncate text-xs font-extrabold text-navy tabular-nums sm:text-sm">
                {l.balance != null ? mask(l.balance) : '—'}
              </dd>
            </div>
          </dl>

          {/* Progress Bar */}
          {paidPct != null && (
            <div className="mt-3.5">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-muted">Repayment progress</span>
                <span className="font-extrabold text-navy tabular-nums">{paidPct}% paid</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface ring-1 ring-line/70">
                <div
                  className={cn('h-full rounded-full transition-all duration-700', l.active ? style.bar : 'bg-success')}
                  style={{ width: `${paidPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Payment History */}
          <div className="mt-4">
            <h3 className="mb-2 text-[11px] font-extrabold tracking-wider text-muted uppercase">
              Payment History ({l.payments.length})
            </h3>
            {l.payments.length === 0 ? (
              <p className="rounded-xl bg-surface px-3.5 py-3 text-xs text-muted ring-1 ring-line/70">
                No payments from released payslips yet.
              </p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface ring-1 ring-line/70">
                {l.payments.map((p) => (
                  <li key={p.periodId} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold text-navy">{p.period}</span>
                      <span className="block text-[11px] text-muted">Paid {formatDate(p.payDate, 'MMM d, yyyy')}</span>
                    </span>
                    <span className="shrink-0 text-[13.5px] font-extrabold text-navy tabular-nums">{mask(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Card>
  )
}
