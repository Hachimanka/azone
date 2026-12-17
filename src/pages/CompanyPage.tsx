import { format, parseISO } from 'date-fns'
import {
  Building2,
  CalendarHeart,
  Eye,
  Headset,
  Mail,
  MapPin,
  PhoneCall,
  Sparkles,
  Target,
} from 'lucide-react'
import { LogoMark } from '@/components/brand/Logo'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Misc'
import { useCompany } from '@/services/queries'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

function contactHref(value: string) {
  const v = value.trim()
  if (v.includes('@')) return { href: `mailto:${v}`, kind: 'email' as const }
  if (/[0-9]{4,}/.test(v)) return { href: `tel:${v.replace(/[^+\d]/g, '')}`, kind: 'phone' as const }
  return null
}

export function CompanyPage() {
  const isDesktop = useIsDesktop()
  const { data, isLoading } = useCompany()

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 rounded-[26px]" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    )
  }

  if (isDesktop) {
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex shrink-0 rounded-2xl border border-line bg-surface p-2 shadow-2xs">
              <LogoMark className="size-9" />
            </span>
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Organization</p>
              <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">{data.name}</h1>
              <p className="mt-0.5 max-w-3xl text-[13px] text-muted">{data.about}</p>
            </div>
          </div>
        </div>

        {/* 3-Stat Hairline Overview Strip */}
        <div className="card grid grid-cols-3 divide-x divide-line overflow-hidden">
          <a href="#company-offices" className="px-5 py-3.5 transition hover:bg-primary-50/35">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <Building2 className="size-3.5 text-primary" /> Company Offices
            </p>
            <p className="mt-1 text-lg font-extrabold text-navy tabular-nums">{data.offices.length} locations</p>
          </a>
          <a href="#company-hotlines" className="px-5 py-3.5 transition hover:bg-primary-50/35">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <Headset className="size-3.5 text-success" /> Direct Hotlines
            </p>
            <p className="mt-1 text-lg font-extrabold text-navy tabular-nums">{data.hotlines.length} contacts</p>
          </a>
          <a href="#company-holidays" className="px-5 py-3.5 transition hover:bg-primary-50/35">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <CalendarHeart className="size-3.5 text-warning" /> Company Holidays
            </p>
            <p className="mt-1 text-lg font-extrabold text-navy tabular-nums">{data.holidays.length} scheduled</p>
          </a>
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="relative overflow-hidden rounded-2xl p-5">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-primary" />
            <div className="flex items-center gap-2.5">
              <span className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <Target className="size-4" />
              </span>
              <h2 className="text-[14.5px] font-extrabold text-navy">Our Mission</h2>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{data.mission}</p>
          </Card>

          <Card className="relative overflow-hidden rounded-2xl p-5">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-violet" />
            <div className="flex items-center gap-2.5">
              <span className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet">
                <Eye className="size-4" />
              </span>
              <h2 className="text-[14.5px] font-extrabold text-navy">Our Vision</h2>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{data.vision}</p>
          </Card>
        </div>

        {/* Core Values */}
        <div className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3">
            <Sparkles className="size-4 text-primary" />
            <h2 className="text-[14px] font-extrabold text-navy">Core Values</h2>
          </div>
          <div className="grid grid-cols-4 divide-x divide-line">
            {data.values.map((v, i) => (
              <div key={v.title} className="p-4.5">
                <span className="inline-flex size-6.5 items-center justify-center rounded-lg bg-primary-50 text-[11px] font-extrabold text-primary tabular-nums">
                  0{i + 1}
                </span>
                <p className="mt-2.5 text-[13.5px] font-extrabold text-navy">{v.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{v.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Hotlines, Offices & Upcoming Holidays */}
        <div className="grid grid-cols-3 gap-4">
          <Card id="company-hotlines" className="scroll-mt-20 overflow-hidden rounded-2xl">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success">
                <Headset className="size-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-extrabold text-navy">Hotlines</h2>
                <p className="text-[11px] text-muted">Direct company support contacts</p>
              </div>
            </div>
            <ul className="divide-y divide-line px-5 py-1.5">
              {data.hotlines.map((h) => {
                const action = contactHref(h.value)
                return (
                  <li key={h.label} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-navy">{h.label}</p>
                      <p className="truncate text-xs text-muted">{h.value}</p>
                    </div>
                    {action && (
                      <a
                        href={action.href}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-primary-50 px-2.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
                      >
                        {action.kind === 'email' ? <Mail className="size-3.5" /> : <PhoneCall className="size-3.5" />}
                        <span>{action.kind === 'email' ? 'Email' : 'Call'}</span>
                      </a>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card id="company-offices" className="scroll-mt-20 overflow-hidden rounded-2xl">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <Building2 className="size-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-extrabold text-navy">Offices</h2>
                <p className="text-[11px] text-muted">Company locations &amp; front desk</p>
              </div>
            </div>
            <ul className="divide-y divide-line px-5 py-1.5">
              {data.offices.map((o) => {
                const phoneLink = o.phone ? contactHref(o.phone) : null
                return (
                  <li key={o.name} className="py-3">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold text-navy">{o.name}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{o.address}</p>
                        {o.phone && (
                          <div className="mt-1">
                            {phoneLink ? (
                              <a href={phoneLink.href} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                                <PhoneCall className="size-3" /> {o.phone}
                              </a>
                            ) : (
                              <p className="text-xs text-muted">{o.phone}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card id="company-holidays" className="scroll-mt-20 overflow-hidden rounded-2xl">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-warning-50 text-warning">
                <CalendarHeart className="size-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-extrabold text-navy">Upcoming Holidays</h2>
                <p className="text-[11px] text-muted">Official non-working &amp; special days</p>
              </div>
            </div>
            <ul className="divide-y divide-line px-5 py-1.5">
              {data.holidays.slice(0, 6).map((h) => {
                const d = parseISO(h.date)
                const isRegular = h.type === 'Regular'
                return (
                  <li key={h.date} className="flex items-center gap-3 py-2.5">
                    <div
                      className={cn(
                        'flex w-10 shrink-0 flex-col items-center justify-center rounded-xl py-1 text-center',
                        isRegular ? 'bg-primary-50 text-primary' : 'bg-warning-50 text-warning',
                      )}
                    >
                      <span className="text-[9px] leading-none font-bold uppercase opacity-85">{format(d, 'MMM')}</span>
                      <span className="mt-0.5 text-[14px] leading-none font-extrabold tabular-nums">{format(d, 'd')}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-navy">{h.name}</p>
                      <p className="text-[11px] text-muted">{formatDate(h.date, 'EEEE, MMMM d')}</p>
                    </div>
                    <Badge size="sm" tone={isRegular ? 'primary' : 'warning'} className="shrink-0 normal-case">
                      {h.type}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Signature Deep Aznar Ocean Company Hero Card */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift sm:p-6">
        <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
        <span
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-12 size-56 rounded-full bg-sky-300/20 blur-3xl"
        />

        <div className="relative lg:flex lg:items-center lg:justify-between lg:gap-8">
          <div className="lg:min-w-0 lg:flex-1">
            <div className="flex items-center gap-3">
              <span className="inline-flex shrink-0 rounded-full bg-white p-1 shadow-xs">
                <LogoMark className="size-10" />
              </span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold tracking-[0.14em] text-sky-200 uppercase">Company Information</p>
                <h1 className="mt-0.5 truncate text-xl leading-tight font-extrabold tracking-tight text-white sm:text-2xl">
                  {data.name}
                </h1>
              </div>
            </div>

            <p className="mt-3.5 text-[13px] leading-relaxed text-sky-100/90 sm:text-sm lg:max-w-2xl">{data.about}</p>
          </div>

          {/* Frosted Quick Stats */}
          <div className="mt-4 grid grid-cols-3 divide-x divide-white/20 rounded-2xl bg-white/12 py-2.5 text-center ring-1 ring-white/20 backdrop-blur-md lg:mt-0 lg:w-[320px] lg:shrink-0 lg:py-3.5">
            <a href="#company-offices" className="px-2 transition hover:opacity-90">
              <p className="text-base font-extrabold text-white tabular-nums">{data.offices.length}</p>
              <p className="text-[10px] font-semibold tracking-wide text-sky-100/80 uppercase">Offices</p>
            </a>
            <a href="#company-hotlines" className="px-2 transition hover:opacity-90">
              <p className="text-base font-extrabold text-white tabular-nums">{data.hotlines.length}</p>
              <p className="text-[10px] font-semibold tracking-wide text-sky-100/80 uppercase">Hotlines</p>
            </a>
            <a href="#company-holidays" className="px-2 transition hover:opacity-90">
              <p className="text-base font-extrabold text-white tabular-nums">{data.holidays.length}</p>
              <p className="text-[10px] font-semibold tracking-wide text-sky-100/80 uppercase">Holidays</p>
            </a>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <div className="grid gap-3.5 md:grid-cols-2">
        <Card className="relative overflow-hidden rounded-2xl p-4.5 sm:p-5.5">
          <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-primary" />
          <div className="flex items-center gap-2.5 pt-0.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
              <Target className="size-4.5" />
            </span>
            <h2 className="text-[15px] font-extrabold text-navy">Our Mission</h2>
          </div>
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">{data.mission}</p>
        </Card>

        <Card className="relative overflow-hidden rounded-2xl p-4.5 sm:p-5.5">
          <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-violet" />
          <div className="flex items-center gap-2.5 pt-0.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet">
              <Eye className="size-4.5" />
            </span>
            <h2 className="text-[15px] font-extrabold text-navy">Our Vision</h2>
          </div>
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">{data.vision}</p>
        </Card>
      </div>

      {/* Core Values */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 px-0.5">
          <Sparkles className="size-4 text-primary" />
          <h2 className="text-[15px] font-extrabold tracking-tight text-navy">Core Values</h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
          {data.values.map((v, i) => (
            <Card key={v.title} className="rounded-2xl p-4">
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary-50 text-xs font-extrabold text-primary tabular-nums">
                0{i + 1}
              </span>
              <p className="mt-2.5 text-[14px] font-extrabold text-navy">{v.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{v.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Hotlines, Offices & Upcoming Holidays */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Hotlines with 1-Tap Call / Email */}
        <Card id="company-hotlines" className="scroll-mt-20 rounded-2xl p-4.5 sm:p-5.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success">
              <Headset className="size-4.5" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-navy">Hotlines</h2>
              <p className="text-[11px] text-muted">Tap to call or email directly</p>
            </div>
          </div>

          <ul className="mt-3.5 divide-y divide-line">
            {data.hotlines.map((h) => {
              const action = contactHref(h.value)
              return (
                <li key={h.label} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-bold text-navy">{h.label}</p>
                    <p className="truncate text-xs text-muted [overflow-wrap:anywhere]">{h.value}</p>
                  </div>
                  {action && (
                    <a
                      href={action.href}
                      aria-label={`${action.kind === 'email' ? 'Email' : 'Call'} ${h.label}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-primary-50 px-2.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
                    >
                      {action.kind === 'email' ? <Mail className="size-3.5" /> : <PhoneCall className="size-3.5" />}
                      <span>{action.kind === 'email' ? 'Email' : 'Call'}</span>
                    </a>
                  )}
                </li>
              )
            })}
          </ul>
        </Card>

        {/* Offices */}
        <Card id="company-offices" className="scroll-mt-20 rounded-2xl p-4.5 sm:p-5.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
              <Building2 className="size-4.5" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-navy">Offices</h2>
              <p className="text-[11px] text-muted">Company locations &amp; front desk</p>
            </div>
          </div>

          <ul className="mt-3.5 divide-y divide-line">
            {data.offices.map((o) => {
              const phoneLink = o.phone ? contactHref(o.phone) : null
              return (
                <li key={o.name} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-bold text-navy">{o.name}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">{o.address}</p>
                      {o.phone && (
                        <div className="mt-1.5">
                          {phoneLink ? (
                            <a
                              href={phoneLink.href}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                            >
                              <PhoneCall className="size-3" /> {o.phone}
                            </a>
                          ) : (
                            <p className="text-xs text-muted">{o.phone}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>

        {/* Upcoming Holidays with Calendar Date Tiles */}
        <Card id="company-holidays" className="scroll-mt-20 rounded-2xl p-4.5 sm:p-5.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-warning-50 text-warning">
              <CalendarHeart className="size-4.5" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-navy">Upcoming Holidays</h2>
              <p className="text-[11px] text-muted">Official non-working &amp; special days</p>
            </div>
          </div>

          <ul className="mt-3.5 divide-y divide-line">
            {data.holidays.slice(0, 6).map((h) => {
              const d = parseISO(h.date)
              const isRegular = h.type === 'Regular'
              return (
                <li key={h.date} className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-0">
                  <div
                    className={cn(
                      'flex w-10 shrink-0 flex-col items-center justify-center rounded-xl py-1 text-center',
                      isRegular ? 'bg-primary-50 text-primary' : 'bg-warning-50 text-warning',
                    )}
                  >
                    <span className="text-[9px] leading-none font-bold uppercase opacity-85">{format(d, 'MMM')}</span>
                    <span className="mt-0.5 text-[14px] leading-none font-extrabold tabular-nums">{format(d, 'd')}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-navy">{h.name}</p>
                    <p className="text-[11px] text-muted">{formatDate(h.date, 'EEEE, MMMM d')}</p>
                  </div>
                  <Badge size="sm" tone={isRegular ? 'primary' : 'warning'} className="shrink-0 normal-case">
                    {h.type}
                  </Badge>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>
    </div>
  )
}
