import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Misc'
import { api } from '@/services/api'
import { useAcceptPrivacy, usePrivacy } from '@/services/queries'
import { useAuth } from '@/store/auth'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

const exportCategories = [
  { label: 'Profile & 201', icon: UserRound, tile: 'bg-primary-50 text-primary' },
  { label: 'DTR & Leaves', icon: Clock, tile: 'bg-success-50 text-success' },
  { label: 'Payslips', icon: Wallet, tile: 'bg-violet-50 text-violet' },
  { label: 'Loans & Requests', icon: Landmark, tile: 'bg-warning-50 text-warning' },
]

/** Data privacy (checklist #86): read and acknowledge the notice, and download a copy of one's own data. */
export function PrivacyPage() {
  const isDesktop = useIsDesktop()
  const { data, isLoading } = usePrivacy()
  const accept = useAcceptPrivacy()
  const employeeNo = useAuth((s) => s.session?.employee.employeeNo)
  const [exporting, setExporting] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  async function download() {
    setExporting(true)
    setExportError(null)
    try {
      const json = await api.exportMyData()
      const url = URL.createObjectURL(new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `my-data-${employeeNo ?? 'aznar'}-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setDownloaded(true)
      window.setTimeout(() => setDownloaded(false), 2500)
    } catch (e) {
      setExportError((e as Error).message)
    } finally {
      setExporting(false)
    }
  }

  if (isDesktop) {
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Data Privacy Act</p>
            <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">Data Privacy</h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Review how Aznar safeguards your employee records and download a portable JSON copy anytime.
            </p>
          </div>
          <Button size="sm" className="h-9.5 px-4 text-xs" onClick={download} disabled={exporting}>
            {downloaded ? (
              <>
                <Check className="size-3.5" /> Downloaded JSON
              </>
            ) : (
              <>
                <Download className="size-3.5" /> {exporting ? 'Preparing…' : 'Export my data (JSON)'}
              </>
            )}
          </Button>
        </div>

        {/* 3-Stat Hairline Compliance Strip */}
        <div className="card grid grid-cols-3 divide-x divide-line overflow-hidden">
          <div className={cn('px-5 py-3.5', data?.current ? 'bg-success-50/35' : data ? 'bg-warning-50/40' : '')}>
            <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">Compliance Status</p>
            <p
              className={cn(
                'mt-1 flex items-center gap-1.5 text-base font-extrabold',
                data?.current ? 'text-success' : data ? 'text-warning' : 'text-navy',
              )}
            >
              {data ? (data.current ? 'Acknowledged' : 'Action needed') : '—'}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">Notice Version</p>
            <p className="mt-1 text-base font-extrabold text-navy">{data ? `Version ${data.version}` : '—'}</p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[10.5px] font-bold tracking-wider text-muted uppercase">Consent Date</p>
            <p className="mt-1 text-base font-extrabold text-navy tabular-nums">
              {data ? (data.consentAt ? formatDate(data.consentAt, 'MMMM d, yyyy') : 'Pending') : '—'}
            </p>
          </div>
        </div>

        {/* 2-Column APAY Workspace */}
        <div className="grid grid-cols-12 items-start gap-5">
          <Card className="col-span-8 min-w-0 overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-xl',
                    data && !data.current ? 'bg-warning-50 text-warning' : 'bg-primary-50 text-primary',
                  )}
                >
                  {data && !data.current ? <ShieldAlert className="size-4" /> : <ShieldCheck className="size-4" />}
                </span>
                <div>
                  <h2 className="text-[14px] font-extrabold text-navy">Privacy Notice</h2>
                  {data && <p className="text-[11px] text-muted">Version {data.version}</p>}
                </div>
              </div>
              {data && (
                <Badge size="sm" tone={data.current ? 'success' : 'warning'} className="normal-case">
                  {data.current ? 'Acknowledged' : 'Action needed'}
                </Badge>
              )}
            </div>

            <div className="p-5">
              {isLoading || !data ? (
                <Skeleton className="h-48 rounded-xl" />
              ) : (
                <>
                  <div className="space-y-3 rounded-xl border border-line bg-bg/50 p-5 text-sm leading-relaxed text-ink">
                    {data.notice.split('\n\n').map((para, i) => (
                      <p key={i} className="whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                  </div>

                  {data.current ? (
                    <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-success-50 px-4 py-3 text-sm font-semibold text-success">
                      <CheckCircle2 className="size-4.5 shrink-0" />
                      <span>
                        You acknowledged this notice{data.consentAt ? ` on ${formatDate(data.consentAt, 'MMMM d, yyyy')}` : ''}.
                      </span>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {data.consentVersion && (
                        <p className="rounded-xl bg-warning-50 px-3.5 py-2.5 text-xs font-medium text-warning">
                          The notice was updated since you last acknowledged version {data.consentVersion}.
                        </p>
                      )}
                      {accept.error && (
                        <p className="rounded-xl bg-danger-50 px-3.5 py-2.5 text-xs font-semibold text-danger">
                          {accept.error.message}
                        </p>
                      )}
                      <Button onClick={() => accept.mutate(data.version)} disabled={accept.isPending}>
                        <ShieldCheck className="size-4" />{' '}
                        {accept.isPending ? 'Saving…' : 'I have read and understood this notice'}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>

          <Card className="col-span-4 min-w-0 overflow-hidden rounded-2xl">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <FileJson className="size-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-extrabold text-navy">Download My Data</h2>
                <p className="text-[11px] text-muted">Portable JSON copy of your records</p>
              </div>
            </div>

            <div className="p-5">
              <p className="text-xs leading-relaxed text-muted">
                Includes everything HR keeps about your employment in one structured file:
              </p>

              <div className="mt-3.5 grid grid-cols-2 gap-2">
                {exportCategories.map(({ label, icon: Icon, tile }) => (
                  <div key={label} className="flex items-center gap-2 rounded-xl border border-line bg-bg/60 p-2.5">
                    <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-lg', tile)}>
                      <Icon className="size-3.5" />
                    </span>
                    <span className="truncate text-[11.5px] font-bold text-navy">{label}</span>
                  </div>
                ))}
              </div>

              {exportError && (
                <p className="mt-3 rounded-xl bg-danger-50 px-3 py-2 text-xs font-semibold text-danger">{exportError}</p>
              )}

              <Button variant="outline" className="mt-4 w-full" onClick={download} disabled={exporting}>
                {downloaded ? (
                  <>
                    <Check className="size-4 text-success" /> Downloaded JSON copy
                  </>
                ) : (
                  <>
                    <Download className="size-4" /> {exporting ? 'Preparing file…' : 'Download my data (JSON)'}
                  </>
                )}
              </Button>

              <p className="mt-4 border-t border-line pt-3 text-[11.5px] leading-relaxed text-muted">
                Need a correction? Update contact info in{' '}
                <Link to="/app/profile" className="font-semibold text-primary hover:underline">
                  My Profile
                </Link>{' '}
                or submit a ticket in{' '}
                <Link to="/app/requests" className="font-semibold text-primary hover:underline">
                  Requests
                </Link>
                .
              </p>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Signature Deep Aznar Ocean Privacy Hero Card */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift sm:p-6">
        <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
        <span
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-sky-300/20 blur-3xl"
        />
        <ShieldCheck aria-hidden className="pointer-events-none absolute top-5 right-4 size-24 text-white/[0.06]" />

        <div className="relative">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold tracking-[0.12em] text-sky-200 uppercase">Data Privacy Act</span>
            {data && (
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ring-1',
                  data.current
                    ? 'bg-emerald-400/20 text-emerald-100 ring-emerald-300/30'
                    : 'bg-amber-400/20 text-amber-100 ring-amber-300/30',
                )}
              >
                <span className={cn('size-1.5 rounded-full', data.current ? 'bg-emerald-300' : 'animate-pulse bg-amber-300')} />
                {data.current ? 'Acknowledged' : 'Action needed'}
              </span>
            )}
          </div>

          <div className="lg:mt-2 lg:flex lg:items-end lg:justify-between lg:gap-8">
            <div className="lg:min-w-0 lg:flex-1">
              <h1 className="mt-2 text-xl leading-tight font-extrabold tracking-tight text-white sm:text-2xl lg:mt-0">
                Data Privacy
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-sky-100/85 sm:text-sm lg:max-w-xl">
                How Aznar protects your personal records and how you can export a full copy anytime.
              </p>
            </div>

            {/* Frosted Status & Quick Action Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/12 p-3 ring-1 ring-white/20 backdrop-blur-md lg:mt-0 lg:shrink-0 lg:gap-5 lg:px-4">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">Notice</p>
                  <p className="mt-0.5 text-xs font-extrabold text-white">{data ? `Version ${data.version}` : '—'}</p>
                </div>
                <span aria-hidden className="h-6 w-px bg-white/20" />
                <div>
                  <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">Consent</p>
                  <p className="mt-0.5 text-xs font-extrabold text-white">
                    {data ? (data.consentAt ? formatDate(data.consentAt, 'MMM d, yyyy') : 'Pending') : '—'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={download}
                disabled={exporting}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#06223d] shadow-xs transition hover:scale-105 disabled:opacity-60"
              >
                {downloaded ? (
                  <>
                    <Check className="size-3.5 text-emerald-600" /> Saved
                  </>
                ) : (
                  <>
                    <Download className="size-3.5 text-[#0b4a7d]" /> {exporting ? 'Preparing…' : 'Export JSON'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,350px)] lg:items-start xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        {/* Privacy Notice Card */}
        <Card className="min-w-0 rounded-2xl p-4.5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-xl',
                  data && !data.current ? 'bg-warning-50 text-warning' : 'bg-primary-50 text-primary',
                )}
              >
                {data && !data.current ? <ShieldAlert className="size-4.5" /> : <ShieldCheck className="size-4.5" />}
              </span>
              <div>
                <h2 className="text-[15px] font-extrabold text-navy">Privacy Notice</h2>
                {data && <p className="text-[11px] text-muted">Version {data.version}</p>}
              </div>
            </div>

            {data && (
              <Badge size="sm" tone={data.current ? 'success' : 'warning'} className="normal-case">
                {data.current ? 'Acknowledged' : 'Action needed'}
              </Badge>
            )}
          </div>

          {isLoading || !data ? (
            <Skeleton className="mt-4 h-44 rounded-xl" />
          ) : (
            <>
              <div className="mt-4 space-y-3 rounded-2xl bg-bg/70 p-4 text-[13.5px] leading-relaxed text-ink sm:p-5 sm:text-sm">
                {data.notice.split('\n\n').map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>

              {data.current ? (
                <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-success-50 px-4 py-3 text-xs font-semibold text-success sm:text-sm">
                  <CheckCircle2 className="size-4.5 shrink-0" />
                  <span>You acknowledged this notice{data.consentAt ? ` on ${formatDate(data.consentAt, 'MMMM d, yyyy')}` : ''}.</span>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {data.consentVersion && (
                    <p className="rounded-xl bg-warning-50 px-3.5 py-2.5 text-xs font-medium text-warning">
                      The notice was updated since you last acknowledged version {data.consentVersion}.
                    </p>
                  )}
                  {accept.error && (
                    <p className="rounded-xl bg-danger-50 px-3.5 py-2.5 text-xs font-semibold text-danger">
                      {accept.error.message}
                    </p>
                  )}
                  <Button className="w-full" onClick={() => accept.mutate(data.version)} disabled={accept.isPending}>
                    <ShieldCheck className="size-4" />{' '}
                    {accept.isPending ? 'Saving…' : 'I have read and understood this notice'}
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>

        {/* Export Your Data Card */}
        <Card className="min-w-0 rounded-2xl p-4.5 sm:p-6 lg:sticky lg:top-24">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
              <FileJson className="size-4.5" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-navy">Download My Data</h2>
              <p className="text-[11px] text-muted">Portable JSON copy of your records</p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted sm:text-sm">
            Includes everything HR keeps about your employment in one structured file:
          </p>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            {exportCategories.map(({ label, icon: Icon, tile }) => (
              <div key={label} className="flex items-center gap-2 rounded-xl bg-bg p-2.5">
                <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-lg', tile)}>
                  <Icon className="size-3.5" />
                </span>
                <span className="truncate text-[11.5px] font-bold text-navy">{label}</span>
              </div>
            ))}
          </div>

          {exportError && (
            <p className="mt-3 rounded-xl bg-danger-50 px-3 py-2 text-xs font-semibold text-danger">{exportError}</p>
          )}

          <Button variant="outline" className="mt-4 w-full" onClick={download} disabled={exporting}>
            {downloaded ? (
              <>
                <Check className="size-4 text-success" /> Downloaded JSON copy
              </>
            ) : (
              <>
                <Download className="size-4" /> {exporting ? 'Preparing file…' : 'Download my data (JSON)'}
              </>
            )}
          </Button>

          <p className="mt-3.5 border-t border-line pt-3 text-[11.5px] leading-relaxed text-muted">
            Need a correction? Update contact info in{' '}
            <Link to="/app/profile" className="font-semibold text-primary hover:underline">
              My Profile
            </Link>{' '}
            or submit a ticket in{' '}
            <Link to="/app/requests" className="font-semibold text-primary hover:underline">
              Requests
            </Link>
            .
          </p>
        </Card>
      </div>
    </div>
  )
}
