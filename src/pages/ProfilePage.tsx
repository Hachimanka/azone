import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import {
  BriefcaseBusiness,
  Building2,
  Camera,
  Check,
  ChevronRight,
  Copy,
  IdCard,
  LogOut,
  Pencil,
  Phone,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, Input } from '@/components/ui/Field'
import { AvatarStudio } from '@/components/profile/AvatarStudio'
import { requestSignOut } from '@/components/shared/WorkspaceReveal'
import { useAuth } from '@/store/auth'
import { api } from '@/services/api'
import type { Employee } from '@/services/types'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

export function ProfilePage() {
  const isDesktop = useIsDesktop()
  const employee = useAuth((s) => s.session?.employee)
  const [editing, setEditing] = useState(false)
  const [editingPhoto, setEditingPhoto] = useState(false)
  const [copiedId, setCopiedId] = useState(false)

  if (!employee) return null

  const copyEmployeeNo = async () => {
    try {
      await navigator.clipboard.writeText(employee.employeeNo)
      setCopiedId(true)
      window.setTimeout(() => setCopiedId(false), 1600)
    } catch {
      // ignore clipboard restrictions
    }
  }

  if (isDesktop) {
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Employee 201</p>
            <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">My Profile</h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Personal contact details, employment record, and masked government IDs synced from APAY.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-9.5 px-3.5 text-xs" onClick={() => setEditingPhoto(true)}>
              <Sparkles className="size-3.5" /> Customize avatar
            </Button>
            <Button size="sm" className="h-9.5 px-4 text-xs" onClick={() => setEditing(true)}>
              <Pencil className="size-3.5" /> Edit contact
            </Button>
          </div>
        </div>

        {/* Clean White Executive Employee Banner Card + 4-Stat Hairline Strip (APAY Style) */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between gap-4 p-5">
            <div className="flex min-w-0 items-center gap-4">
              <button
                type="button"
                onClick={() => setEditingPhoto(true)}
                className="group relative shrink-0 rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-100"
                aria-label="Change profile picture"
              >
                <Avatar name={employee.fullName} src={employee.avatarUrl} className="size-16 text-xl ring-4 ring-primary-50" />
                <span className="absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full bg-primary text-white shadow-sm ring-2 ring-surface transition group-hover:scale-110">
                  <Camera className="size-3" />
                </span>
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-extrabold text-navy">{employee.fullName}</h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[10.5px] font-bold text-success">
                    <span className="size-1.5 rounded-full bg-success" />
                    {employee.employmentType}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-ink">
                  {employee.position} · <span className="font-normal text-muted">{employee.department}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={copyEmployeeNo}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-bg/60 px-3 py-1.5 text-xs font-bold text-navy transition hover:border-primary/40 hover:bg-primary-50/40 hover:text-primary"
              title="Copy employee number"
            >
              <span className="tabular-nums">{employee.employeeNo}</span>
              {copiedId ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5 text-muted" />}
            </button>
          </div>

          <div className="grid grid-cols-4 divide-x divide-line border-t border-line bg-bg/35">
            <div className="px-5 py-3">
              <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Department</p>
              <p className="mt-0.5 truncate text-xs font-bold text-navy">{employee.department}</p>
            </div>
            <div className="px-5 py-3">
              <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Date Hired</p>
              <p className="mt-0.5 text-xs font-bold text-navy tabular-nums">{formatDate(employee.dateHired, 'MMMM d, yyyy')}</p>
            </div>
            <div className="px-5 py-3">
              <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Immediate Head</p>
              <p className="mt-0.5 truncate text-xs font-bold text-navy">{employee.manager}</p>
            </div>
            <div className="px-5 py-3">
              <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Work Schedule</p>
              <p className="mt-0.5 truncate text-xs font-bold text-navy">{employee.workSchedule}</p>
            </div>
          </div>
        </div>

        {/* 2x2 Structured Profile Cards */}
        <div className="grid grid-cols-2 gap-4">
          <Section
            icon={UserRound}
            tile="bg-primary-50 text-primary"
            title="Personal & Contact"
            action={
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-bg/60 px-2.5 py-1 text-xs font-semibold text-navy transition hover:border-primary/40 hover:text-primary"
              >
                <Pencil className="size-3" /> Edit
              </button>
            }
          >
            <Row label="Email" value={employee.email} href={`mailto:${employee.email}`} />
            <Row label="Mobile" value={employee.phone} href={`tel:${employee.phone.replace(/\s+/g, '')}`} />
            <Row label="Address" value={employee.address} />
            <Row label="Birthday" value={formatDate(employee.birthday, 'MMMM d')} />
          </Section>

          <Section icon={BriefcaseBusiness} tile="bg-violet-50 text-violet" title="Employment">
            <Row label="Employee No." value={employee.employeeNo} />
            <Row label="Department" value={employee.department} />
            <Row label="Position" value={employee.position} />
            <Row label="Immediate Head" value={employee.manager} />
            <Row label="Date Hired" value={formatDate(employee.dateHired, 'MMMM d, yyyy')} />
            <Row label="Schedule" value={employee.workSchedule} />
          </Section>

          <Card className="min-w-0 rounded-2xl p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success">
                <IdCard className="size-4.5" />
              </span>
              <div>
                <h2 className="text-[14.5px] font-extrabold text-navy">Government IDs</h2>
                <p className="text-[11px] text-muted">Masked for security · Contact HR to update</p>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                ['SSS', employee.govIds.sss],
                ['PhilHealth', employee.govIds.philhealth],
                ['Pag-IBIG', employee.govIds.pagibig],
                ['TIN', employee.govIds.tin],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl border border-line bg-bg/60 p-3">
                  <dt className="text-[10.5px] font-bold tracking-wider text-muted uppercase">{label}</dt>
                  <dd className="mt-1 truncate text-sm font-extrabold text-navy tabular-nums">{val || '—'}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Section
            icon={Phone}
            tile="bg-warning-50 text-warning"
            title="Emergency Contact"
            action={
              employee.emergencyContact.phone ? (
                <a
                  href={`tel:${employee.emergencyContact.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-success-50 px-2.5 py-1 text-xs font-bold text-success transition hover:bg-success hover:text-white"
                >
                  <PhoneCall className="size-3" /> Call
                </a>
              ) : undefined
            }
          >
            <Row label="Name" value={employee.emergencyContact.name} />
            <Row label="Relationship" value={employee.emergencyContact.relation} />
            <Row
              label="Phone"
              value={employee.emergencyContact.phone}
              href={employee.emergencyContact.phone ? `tel:${employee.emergencyContact.phone.replace(/\s+/g, '')}` : undefined}
            />
          </Section>
        </div>

        {editing && <EditContactDialog employee={employee} onClose={() => setEditing(false)} />}
        {editingPhoto && <AvatarStudio employee={employee} onClose={() => setEditingPhoto(false)} />}
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Digital Employee ID Hero Card */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift sm:p-6">
        <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
        <span
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-12 size-56 rounded-full bg-sky-300/20 blur-3xl"
        />

        <div className="relative">
          {/* Top ID Strip */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={copyEmployeeNo}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white ring-1 ring-white/25 backdrop-blur-xs transition hover:bg-white/25"
              title="Copy employee number"
            >
              <span className="tabular-nums">{employee.employeeNo}</span>
              {copiedId ? <Check className="size-3 text-emerald-300" /> : <Copy className="size-3 opacity-80" />}
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-1 text-[10.5px] font-bold text-emerald-100 ring-1 ring-emerald-300/30">
              <span className="size-1.5 rounded-full bg-emerald-300" />
              {employee.employmentType}
            </span>
          </div>

          {/* Avatar + Identity & Summary Dock (horizontal 2-zone on laptop) */}
          <div className="lg:mt-4 lg:flex lg:items-center lg:justify-between lg:gap-6">
            <div className="mt-4 flex items-center gap-4 lg:mt-0 lg:min-w-0 lg:flex-1">
              <button
                type="button"
                onClick={() => setEditingPhoto(true)}
                className="group relative shrink-0 rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
                aria-label={employee.avatarUrl ? 'Change profile picture' : 'Add profile picture'}
              >
                <Avatar
                  name={employee.fullName}
                  src={employee.avatarUrl}
                  className="size-20 text-2xl ring-4 ring-white/25 sm:size-22"
                />
                <span className="absolute right-0 bottom-0 flex size-7 items-center justify-center rounded-full bg-white text-[#06223d] shadow-md ring-2 ring-[#0b4a7d] transition group-hover:scale-110">
                  <Camera className="size-3.5" />
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <h1 className="truncate text-[21px] leading-tight font-extrabold tracking-tight text-white sm:text-2xl">
                  {employee.fullName}
                </h1>
                <p className="mt-0.5 truncate text-xs font-semibold text-sky-100/90 sm:text-sm">{employee.position}</p>
                <p className="mt-0.5 truncate text-xs text-sky-100/75">{employee.department}</p>
              </div>
            </div>

            {/* Frosted Bottom Summary + Quick Edit Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/12 p-3 ring-1 ring-white/20 backdrop-blur-md lg:mt-0 lg:shrink-0 lg:gap-5 lg:px-4">
              <div className="flex min-w-0 items-center gap-4">
                <div>
                  <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">Date hired</p>
                  <p className="mt-0.5 text-xs font-extrabold text-white">{formatDate(employee.dateHired, 'MMM d, yyyy')}</p>
                </div>
                <span aria-hidden className="h-6 w-px bg-white/20" />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold tracking-wide text-sky-100/75 uppercase">Manager</p>
                  <p className="mt-0.5 truncate text-xs font-extrabold text-white">{employee.manager}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPhoto(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold text-white ring-1 ring-white/25 transition hover:bg-white/25"
                >
                  <Sparkles className="size-3.5" /> Avatar
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#06223d] shadow-xs transition hover:scale-105"
                >
                  <Pencil className="size-3.5 text-[#0b4a7d]" /> Edit contact
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Profile Information Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Personal & Contact */}
        <Section
          icon={UserRound}
          tile="bg-primary-50 text-primary"
          title="Personal & Contact"
          action={
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
            >
              <Pencil className="size-3" /> Edit
            </button>
          }
        >
          <Row label="Email" value={employee.email} href={`mailto:${employee.email}`} />
          <Row label="Mobile" value={employee.phone} href={`tel:${employee.phone.replace(/\s+/g, '')}`} />
          <Row label="Address" value={employee.address} />
          <Row label="Birthday" value={formatDate(employee.birthday, 'MMMM d')} />
        </Section>

        {/* Employment */}
        <Section icon={BriefcaseBusiness} tile="bg-violet-50 text-violet" title="Employment">
          <Row label="Employee No." value={employee.employeeNo} />
          <Row label="Department" value={employee.department} />
          <Row label="Position" value={employee.position} />
          <Row label="Immediate Head" value={employee.manager} />
          <Row label="Date Hired" value={formatDate(employee.dateHired, 'MMMM d, yyyy')} />
          <Row label="Schedule" value={employee.workSchedule} />
        </Section>

        {/* Government IDs — Clean 2x2 Tile Grid */}
        <Card className="min-w-0 rounded-2xl p-4.5 sm:p-5.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success">
              <IdCard className="size-4.5" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-navy">Government IDs</h2>
              <p className="text-[11px] text-muted">Masked for security · Contact HR to update</p>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            {[
              ['SSS', employee.govIds.sss],
              ['PhilHealth', employee.govIds.philhealth],
              ['Pag-IBIG', employee.govIds.pagibig],
              ['TIN', employee.govIds.tin],
            ].map(([label, val]) => (
              <div key={label} className="rounded-xl bg-bg p-3">
                <dt className="text-[10.5px] font-bold tracking-wider text-muted uppercase">{label}</dt>
                <dd className="mt-1 truncate text-xs font-extrabold text-navy tabular-nums sm:text-sm">{val || '—'}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-3.5 flex items-center gap-1.5 text-[11.5px] text-muted">
            <ShieldCheck className="size-3.5 shrink-0 text-success" />
            Protected under company data privacy policy.
          </p>
        </Card>

        {/* Emergency Contact */}
        <Section
          icon={Phone}
          tile="bg-warning-50 text-warning"
          title="Emergency Contact"
          action={
            employee.emergencyContact.phone ? (
              <a
                href={`tel:${employee.emergencyContact.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1 rounded-lg bg-success-50 px-2.5 py-1 text-xs font-bold text-success transition hover:bg-success hover:text-white"
              >
                <PhoneCall className="size-3" /> Call
              </a>
            ) : undefined
          }
        >
          <Row label="Name" value={employee.emergencyContact.name} />
          <Row label="Relationship" value={employee.emergencyContact.relation} />
          <Row
            label="Phone"
            value={employee.emergencyContact.phone}
            href={employee.emergencyContact.phone ? `tel:${employee.emergencyContact.phone.replace(/\s+/g, '')}` : undefined}
          />
        </Section>
      </div>

      {/* Account & Quick Links */}
      <Card className="divide-y divide-line overflow-hidden rounded-2xl lg:grid lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        <Link to="/app/company" className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-bg/70 sm:px-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <Building2 className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-navy group-hover:text-primary">Company Info</p>
            <p className="text-[11.5px] text-muted">Offices, hotlines &amp; holiday schedule</p>
          </div>
          <ChevronRight className="size-4 text-muted group-hover:text-primary" />
        </Link>

        <Link to="/app/privacy" className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-bg/70 sm:px-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success">
            <ShieldCheck className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-navy group-hover:text-primary">Data Privacy</p>
            <p className="text-[11.5px] text-muted">Privacy notice &amp; export my records</p>
          </div>
          <ChevronRight className="size-4 text-muted group-hover:text-primary" />
        </Link>

        <button
          type="button"
          onClick={() => requestSignOut()}
          className="group flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-danger-50/50 sm:px-5"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-danger-50 text-danger">
            <LogOut className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-danger">Sign out</p>
            <p className="text-[11.5px] text-muted">Log out of AZONE on this device</p>
          </div>
        </button>
      </Card>

      {editing && <EditContactDialog employee={employee} onClose={() => setEditing(false)} />}
      {editingPhoto && <AvatarStudio employee={employee} onClose={() => setEditingPhoto(false)} />}
    </div>
  )
}

function Section({
  icon: Icon,
  tile,
  title,
  action,
  children,
}: {
  icon: typeof UserRound
  tile: string
  title: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Card className="min-w-0 rounded-2xl p-4.5 sm:p-5.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', tile)}>
            <Icon className="size-4.5" />
          </span>
          <h2 className="text-[15px] font-extrabold text-navy">{title}</h2>
        </div>
        {action}
      </div>
      <dl className="mt-3 divide-y divide-line">{children}</dl>
    </Card>
  )
}

function Row({ label, value, href }: { label: string; value: string; href?: string }) {
  const formatted = value.includes('@') ? (
    <>
      {value.slice(0, value.indexOf('@'))}
      <wbr />
      {value.slice(value.indexOf('@'))}
    </>
  ) : (
    value
  )

  return (
    <div className="grid grid-cols-[100px_minmax(0,1fr)] items-baseline gap-3 py-2.5 text-[13.5px] sm:grid-cols-[126px_minmax(0,1fr)] sm:text-sm">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="font-semibold text-navy [overflow-wrap:anywhere]">
        {href ? (
          <a href={href} className="text-primary hover:underline">
            {formatted}
          </a>
        ) : (
          formatted
        )}
      </dd>
    </div>
  )
}

const schema = z.object({
  phone: z.string().trim().min(7, 'Enter a valid number'),
  address: z.string().trim().min(5, 'Enter your address'),
  emergencyContact: z.object({
    name: z.string().trim().min(2, 'Required'),
    relation: z.string().trim().min(2, 'Required'),
    phone: z.string().trim().min(7, 'Enter a valid number'),
  }),
})

type FormValues = z.infer<typeof schema>

function EditContactDialog({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const setEmployee = useAuth((s) => s.setEmployee)
  const save = useMutation({ mutationFn: api.updateContact, onSuccess: setEmployee })
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { phone: employee.phone, address: employee.address, emergencyContact: employee.emergencyContact },
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Edit contact details">
      <form
        className="space-y-4"
        onSubmit={handleSubmit(async (v) => {
          await save.mutateAsync(v)
          onClose()
        })}
      >
        <Field label="Mobile" error={errors.phone?.message}>
          <Input {...register('phone')} inputMode="tel" />
        </Field>
        <Field label="Address" error={errors.address?.message}>
          <Input {...register('address')} />
        </Field>
        <p className="pt-2 text-xs font-bold uppercase tracking-wider text-muted">Emergency contact</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name" error={errors.emergencyContact?.name?.message}>
            <Input {...register('emergencyContact.name')} />
          </Field>
          <Field label="Relationship" error={errors.emergencyContact?.relation?.message}>
            <Input {...register('emergencyContact.relation')} />
          </Field>
        </div>
        <Field label="Phone" error={errors.emergencyContact?.phone?.message}>
          <Input {...register('emergencyContact.phone')} inputMode="tel" />
        </Field>
        <Button type="submit" className="w-full" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save changes'}
        </Button>
      </form>
    </Dialog>
  )
}
