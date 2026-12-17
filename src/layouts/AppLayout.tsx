import { Fragment, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import * as DM from '@radix-ui/react-dropdown-menu'
import { motion } from 'motion/react'
import {
  Bell,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  FileText,
  House,
  CalendarDays,
  LogOut,
  Megaphone,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react'
import { formatDistanceToNowStrict } from 'date-fns'
import { Logo, LogoMark } from '@/components/brand/Logo'
import { Avatar } from '@/components/ui/Avatar'
import { Dialog } from '@/components/ui/Dialog'
import { InstallButton } from '@/components/pwa/InstallButton'
import { PullToRefresh } from '@/components/shared/PullToRefresh'
import { requestSignOut, useWorkspaceReveal } from '@/components/shared/WorkspaceReveal'
import { useAnnouncementReads } from '@/store/announcements'
import { useAuth } from '@/store/auth'
import { applyTheme, toggleThemeFromElement, useTheme } from '@/store/theme'
import { useBreadcrumb } from '@/store/breadcrumb'
import { useAnnouncements, useMarkNotificationsRead, useNotifications, usePrivacy } from '@/services/queries'
import { cn } from '@/lib/cn'
import { desktopNavGroups, mainNav } from './nav'

export function AppLayout() {
  const location = useLocation()
  const isHome = location.pathname === '/app' || location.pathname === '/app/'
  const revealPhase = useWorkspaceReveal((s) => s.phase)
  useApplyTheme()
  return (
    // Sidebar runs the full height (logo on top); the top bar only spans the content column beside it.
    <div
      className={cn(
        'flex min-h-dvh bg-bg',
        revealPhase !== 'idle' && 'transition-transform duration-[850ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform',
        revealPhase === 'loading' && 'scale-[0.955]',
        revealPhase === 'opening' && 'scale-100',
      )}
    >
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar seamless={isHome} />
        <PullToRefresh />
        <main
          className={cn(
            'min-w-0 flex-1 px-3.5 pb-24 sm:px-6 sm:pb-28 lg:px-5 lg:pt-5 lg:pb-8 xl:px-6',
            isHome ? 'pt-0' : 'pt-4 sm:pt-5',
          )}
        >
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mx-auto max-w-[1400px] lg:max-w-none"
          >
            <Suspense
              fallback={
                <div className="flex min-h-[50dvh] items-center justify-center">
                  <span className="size-8 animate-spin rounded-full border-3 border-primary-100 border-t-primary" />
                </div>
              }
            >
              <PrivacyBanner />
              <Outlet />
            </Suspense>
          </motion.div>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

function Topbar({ seamless }: { seamless?: boolean }) {
  const employee = useAuth((s) => s.session?.employee)
  const navigate = useNavigate()
  const dark = useTheme((s) => s.theme === 'dark')

  return (
    <header
      className={cn(
        'safe-top print:hidden sticky top-0 z-40 border-b border-line bg-surface/95 text-ink backdrop-blur-xl transition-colors dark:bg-[#06223d] dark:text-white',
        seamless ? 'dark:border-transparent' : 'dark:border-white/10 dark:shadow-xs',
      )}
    >
      <div className="flex h-15 items-center justify-between px-4 sm:px-6 lg:h-[clamp(48px,6.5vh,66px)] lg:px-5 xl:px-6">
        {/* The logo lives in the sidebar on desktop; phones/tablets have no sidebar, so it stays here. */}
        <Logo to="/app" inverted={dark} className="lg:hidden" />
        <Breadcrumb />

        <div className="flex items-center gap-1 sm:gap-3">
          <InstallButton variant={dark ? 'white' : 'soft'} size="sm" className="hidden md:inline-flex" />
          <ThemeToggle />
          <NotificationBell />
          {employee && (
            <DM.Root>
              <DM.Trigger className="flex items-center gap-3 rounded-full p-1 transition hover:bg-primary-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-100 sm:rounded-2xl sm:pr-3 dark:hover:bg-white/15 dark:focus-visible:ring-white/25">
                <Avatar
                  name={employee.fullName}
                  src={employee.avatarUrl}
                  className="size-9 ring-2 ring-primary-100 dark:ring-white/40"
                />
                <span className="hidden text-left sm:block">
                  <span className="block text-sm font-semibold text-navy dark:text-white">{employee.fullName}</span>
                  <span className="block text-xs text-muted dark:text-sky-100/80">Employee</span>
                </span>
                <ChevronDown className="hidden size-4 text-muted sm:block dark:text-sky-100/80" />
              </DM.Trigger>
              <DM.Portal>
                <DM.Content
                  align="end"
                  sideOffset={10}
                  className="z-50 w-72 overflow-hidden rounded-[22px] border border-line bg-surface p-2 shadow-float select-none"
                >
                  {/* Mini Deep Ocean Employee Card Header */}
                  <DM.Item
                    onSelect={() => navigate('/app/profile')}
                    className="relative mb-1.5 flex cursor-pointer items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-3.5 text-white outline-none transition hover:brightness-105 data-highlighted:brightness-105"
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full bg-sky-300/20 blur-xl"
                    />
                    <Avatar
                      name={employee.fullName}
                      src={employee.avatarUrl}
                      className="relative size-11 shrink-0 text-sm ring-2 ring-white/35"
                    />
                    <div className="relative min-w-0 flex-1">
                      <span className="block truncate text-sm font-extrabold text-white">{employee.fullName}</span>
                      <span className="block truncate text-[11.5px] text-sky-100/85">{employee.position}</span>
                      <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white ring-1 ring-white/20">
                        {employee.employeeNo}
                      </span>
                    </div>
                  </DM.Item>

                  <div className="space-y-0.5">
                    <MenuItem icon={UserRound} hint="Personal, IDs & contact" onSelect={() => navigate('/app/profile')}>
                      My Profile
                    </MenuItem>
                    <MenuItem icon={Building2} hint="Offices, hotlines & holidays" onSelect={() => navigate('/app/company')}>
                      Company Info
                    </MenuItem>
                    <MenuItem icon={ShieldCheck} hint="Consent & export my data" onSelect={() => navigate('/app/privacy')}>
                      Data Privacy
                    </MenuItem>
                  </div>

                  <DM.Separator className="my-1.5 h-px bg-line" />
                  <MenuItem icon={LogOut} danger onSelect={() => requestSignOut()}>
                    Sign out
                  </MenuItem>
                </DM.Content>
              </DM.Portal>
            </DM.Root>
          )}
        </div>
      </div>
    </header>
  )
}

function MenuItem({
  icon: Icon,
  hint,
  children,
  onSelect,
  danger,
}: {
  icon: typeof House
  hint?: string
  children: React.ReactNode
  onSelect: () => void
  danger?: boolean
}) {
  return (
    <DM.Item
      onSelect={onSelect}
      className={cn(
        'group flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 outline-none transition',
        danger
          ? 'text-danger data-highlighted:bg-danger-50 data-highlighted:text-danger'
          : 'text-navy data-highlighted:bg-primary-50/80 data-highlighted:text-primary',
      )}
    >
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-xl transition',
          danger
            ? 'bg-danger-50 text-danger group-data-highlighted:bg-danger group-data-highlighted:text-white'
            : 'bg-bg text-primary group-data-highlighted:bg-primary group-data-highlighted:text-white',
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-bold">{children}</span>
        {hint && <span className="block truncate text-[11px] font-medium text-muted">{hint}</span>}
      </span>
      {!danger && <ChevronRight className="size-4 shrink-0 text-muted/60 group-data-highlighted:text-primary" />}
    </DM.Item>
  )
}

function NotificationBell() {
  const { data = [] } = useNotifications()
  const markRead = useMarkNotificationsRead()
  const navigate = useNavigate()
  const unread = data.filter((n) => !n.read).length

  return (
    <DM.Root>
      <DM.Trigger
        className="relative rounded-full p-2.5 text-ink transition hover:bg-primary-50 hover:text-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-100 dark:text-white dark:hover:bg-white/15 dark:hover:text-white dark:focus-visible:ring-white/25"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute top-2 right-2 size-2.5 rounded-full bg-danger ring-2 ring-surface dark:ring-[#06223d]" />
        )}
      </DM.Trigger>
      <DM.Portal>
        <DM.Content
          align="end"
          sideOffset={8}
          className="z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-2 shadow-float"
        >
          <div className="flex items-center justify-between px-2.5 py-2">
            <p className="font-bold text-navy">Notifications</p>
            {unread > 0 && (
              <button className="text-xs font-semibold text-primary hover:underline" onClick={() => markRead.mutate(undefined)}>
                Mark all read
              </button>
            )}
          </div>
          {data.slice(0, 4).map((n) => (
            <DM.Item
              key={n.id}
              onSelect={() => {
                markRead.mutate([n.id])
                if (n.link) navigate(n.link)
              }}
              className="flex cursor-pointer gap-3 rounded-xl px-2.5 py-2.5 outline-none data-highlighted:bg-primary-50"
            >
              <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-primary')} />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-navy">{n.title}</span>
                <span className="block truncate text-xs text-muted">{n.body}</span>
                <span className="mt-0.5 block text-[11px] text-muted/80">
                  {formatDistanceToNowStrict(new Date(n.createdAt), { addSuffix: true })}
                </span>
              </span>
            </DM.Item>
          ))}
          <DM.Item asChild>
            <Link
              to="/app/notifications"
              className="mt-1 block rounded-xl px-2.5 py-2 text-center text-sm font-semibold text-primary outline-none data-highlighted:bg-primary-50"
            >
              See all notifications
            </Link>
          </DM.Item>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  )
}

const COLLAPSED_KEY = 'azone-sidebar-collapsed'

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

function useUnreadAnnouncementsCount() {
  const { data } = useAnnouncements()
  const readIds = useAnnouncementReads((s) => s.readIds)
  return useMemo(() => {
    if (!data?.length) return 0
    const readSet = new Set(readIds)
    return data.filter((a) => !readSet.has(a.id)).length
  }, [data, readIds])
}

function Sidebar() {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const unreadAnnouncements = useUnreadAnnouncementsCount()
  const employee = useAuth((s) => s.session?.employee)

  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, c ? '0' : '1')
      } catch {
        // Storage unavailable (private mode); the toggle still works for this visit.
      }
      return !c
    })

  return (
    <div
      className={cn(
        'relative z-50 hidden shrink-0 border-r border-line bg-surface transition-[width] duration-300 ease-out lg:block print:hidden',
        collapsed ? 'w-[72px]' : 'w-[228px] xl:w-[244px] 2xl:w-[260px]',
      )}
    >
      <aside className="sticky top-0 flex h-dvh flex-col">
        {/* Same height as the top bar so the logo row lines up with it (matching APAY) */}
        <div className={cn('flex h-[clamp(48px,6.5vh,66px)] shrink-0 items-center', collapsed ? 'justify-center' : 'pl-5')}>
          {collapsed ? (
            <Link to="/app" aria-label="AZone home" className="transition hover:scale-105">
              <LogoMark animate className="size-8" />
            </Link>
          ) : (
            <Logo to="/app" className="origin-left scale-[0.84] xl:scale-[0.9] 2xl:scale-95" />
          )}
        </div>

        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute top-[clamp(12px,calc(3.25vh-12px),21px)] -right-3 z-10 flex size-6 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-700 text-white shadow-[0_6px_16px_-6px_rgb(11_79_138/0.6)] ring-4 ring-bg transition hover:scale-110 focus:outline-none focus-visible:ring-primary-200"
        >
          <ChevronLeft className={cn('size-3.5 transition-transform duration-300', collapsed && 'rotate-180')} strokeWidth={2.5} />
        </button>

        {/* Grouped fluid navigation matching APAY's sidebar rhythm */}
        <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-3 pt-[clamp(14px,2.2vh,24px)] pb-[clamp(8px,1.4vh,16px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <nav className="flex flex-col gap-[clamp(10px,1.8vh,20px)]">
            {desktopNavGroups.map((group, gi) => (
              <div key={group.label}>
                {collapsed ? (
                  gi > 0 && <div className="mx-auto mb-2 h-px w-7 bg-line" />
                ) : (
                  <p className="truncate px-3 pb-1 text-[10px] leading-none font-bold tracking-wider text-muted/70 uppercase 2xl:text-[11px]">
                    {group.label}
                  </p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <SideLink
                      key={item.to}
                      {...item}
                      collapsed={collapsed}
                      badge={item.to === '/app/announcements' ? unreadAnnouncements : 0}
                    />
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Subtle pinned footer matching APAY */}
        {employee && (
          <div className={cn('mt-auto shrink-0 border-t border-line px-3 py-2', collapsed && 'flex justify-center px-2')}>
            {collapsed ? (
              <span
                title={`${employee.fullName} · ${employee.employeeNo}`}
                className="flex size-8 items-center justify-center rounded-xl bg-primary-50 text-primary"
              >
                <ShieldCheck className="size-4" />
              </span>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-bg/80 px-2.5 py-1.5">
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-semibold text-navy">Employee Portal</p>
                  <p className="truncate text-[10px] text-muted">Synced with APAY</p>
                </div>
                <span className="size-2 shrink-0 rounded-full bg-success" title="Live connection" />
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  )
}

function SideLink({
  to,
  label,
  icon: Icon,
  end,
  collapsed,
  badge = 0,
}: {
  to: string
  label: string
  icon: typeof House
  end?: boolean
  collapsed?: boolean
  badge?: number
}) {
  return (
    <NavLink
      to={to}
      end={end}
      title={collapsed ? label : undefined}
      aria-label={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-2.5 rounded-lg py-[clamp(5px,0.8vh,8.5px)] text-[12.5px] leading-[17px] font-medium transition-all duration-200 xl:text-[13px] xl:leading-[18px] 2xl:text-[13.5px] 2xl:leading-5',
          collapsed ? 'justify-center px-0' : 'px-3',
          isActive
            ? 'bg-primary text-white shadow-[0_6px_16px_-6px_rgb(11_79_138/0.55)]'
            : cn('text-ink hover:bg-primary-50 hover:text-primary', !collapsed && 'hover:translate-x-0.5'),
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className="relative shrink-0">
            <Icon className="size-4 shrink-0 2xl:size-[17px]" />
            {collapsed && badge > 0 && (
              <span className="absolute -top-1 -right-1 size-2 rounded-full bg-danger ring-2 ring-surface" />
            )}
          </span>
          {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
          {!collapsed && badge > 0 && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums',
                isActive ? 'bg-white/20 text-white' : 'bg-primary-50 text-primary',
              )}
            >
              {badge > 9 ? '9+' : badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

/** Sections a crumb can name: the sidebar nav plus pages reached from the top bar. */
const crumbSections = [
  ...mainNav.filter((n) => !n.end),
  { to: '/app/profile', label: 'My Profile' },
  { to: '/app/notifications', label: 'Notifications' },
  { to: '/app/company', label: 'Company' },
  { to: '/app/privacy', label: 'Data Privacy' },
]

/** Asks the employee to read the privacy notice until they acknowledge the current version (checklist #86). */
function PrivacyBanner() {
  const { pathname } = useLocation()
  const { data } = usePrivacy()
  if (!data || data.current || pathname.startsWith('/app/privacy')) return null
  return (
    <Link
      to="/app/privacy"
      className="mb-5 flex items-center gap-3 rounded-2xl border border-warning/30 bg-warning-50 px-4 py-3 text-sm text-ink transition hover:border-warning"
    >
      <ShieldCheck className="size-5 shrink-0 text-warning" />
      <span className="flex-1">
        {data.consentVersion ? 'Our privacy notice was updated.' : 'Please read our privacy notice.'} Tap to review and acknowledge it.
      </span>
      <ChevronRight className="size-4 text-muted" />
    </Link>
  )
}

/** Dashboard › section › record (the record label comes from the detail page via useDetailCrumb), same as APAY. */
function Breadcrumb() {
  const { pathname } = useLocation()
  const detail = useBreadcrumb((s) => s.detail)
  const path = pathname.replace(/\/+$/, '')
  const section = crumbSections.find((s) => path === s.to || path.startsWith(`${s.to}/`))

  const items: { label: string; to?: string }[] = [{ label: 'Dashboard', to: '/app' }]
  if (section && path === section.to) items.push({ label: section.label })
  else if (section) items.push({ label: section.label, to: section.to }, { label: detail ?? '…' })

  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 lg:block">
      <ol className="flex items-center gap-2 text-[13.5px] font-bold">
        {items.map((c, i) => {
          const last = i === items.length - 1
          return (
            <Fragment key={i}>
              {i > 0 && (
                <li aria-hidden className="text-muted dark:text-sky-200/60">
                  <ChevronRight className="size-3.5" strokeWidth={3} />
                </li>
              )}
              <li className="flex min-w-0 items-baseline gap-1.5">
                {i === 0 && <HomeIcon className="h-[13px] w-[15px] shrink-0 self-baseline text-primary dark:text-sky-300" />}
                {last || !c.to ? (
                  <span
                    aria-current={last ? 'page' : undefined}
                    className={cn(
                      'truncate',
                      last ? 'text-primary dark:text-white' : 'text-navy dark:text-sky-100/85',
                    )}
                  >
                    {c.label}
                  </span>
                ) : (
                  <Link
                    to={c.to}
                    className="truncate text-navy transition-colors hover:text-primary dark:text-sky-100/85 dark:hover:text-white"
                  >
                    {c.label}
                  </Link>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

const bottomTabs = [
  { to: '/app/announcements', label: 'Updates', ariaLabel: 'Announcements', icon: Megaphone },
  { to: '/app/payslips', label: 'Payslip', icon: FileText },
  { to: '/app', label: 'Home', icon: House, end: true, center: true },
  { to: '/app/leaves', label: 'Leaves', icon: CalendarDays },
]

const bottomTabPaths = new Set(bottomTabs.map((t) => t.to))
const moreNav = mainNav.filter((item) => !bottomTabPaths.has(item.to))

function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false)
  const location = useLocation()
  const unreadAnnouncements = useUnreadAnnouncementsCount()
  const inMore = !bottomTabs.some((t) => (t.end ? location.pathname === t.to : location.pathname.startsWith(t.to)))

  return (
    <>
      <nav className="safe-bottom print:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-end pb-1.5">
          {bottomTabs.map(({ to, label, ariaLabel, icon: Icon, end, center }) => {
            const badge = to === '/app/announcements' ? unreadAnnouncements : 0
            if (center) {
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  aria-label={ariaLabel ?? label}
                  className={({ isActive }) =>
                    cn(
                      'group flex flex-col items-center justify-end gap-0.5 text-[10.5px] transition',
                      isActive ? 'font-bold text-primary' : 'font-semibold text-muted',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          '-mt-5 flex size-12 items-center justify-center rounded-full ring-4 ring-surface transition-all duration-200 active:scale-95',
                          isActive
                            ? 'bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] text-white shadow-[0_8px_20px_-4px_rgb(11_79_138/0.55)]'
                            : 'border border-line bg-surface text-primary shadow-[0_6px_16px_-6px_rgb(15_27_61/0.2)] group-hover:border-primary/40',
                        )}
                      >
                        <Icon className="size-[22px]" strokeWidth={isActive ? 2.4 : 2.1} />
                      </span>
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              )
            }

            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                aria-label={ariaLabel ?? label}
                className={({ isActive }) =>
                  cn(
                    'flex h-full flex-col items-center justify-end gap-1 pt-2 text-[10.5px] font-semibold transition',
                    isActive ? 'text-primary' : 'text-muted',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="relative">
                      <Icon className={cn('size-5 transition-transform', isActive && '-translate-y-0.5')} strokeWidth={isActive ? 2.5 : 2} />
                      {badge > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9.5px] leading-none font-bold text-white ring-2 ring-surface tabular-nums">
                          {badge > 9 ? '9+' : badge}
                        </span>
                      )}
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            )
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={cn(
              'flex h-full flex-col items-center justify-end gap-1 pt-2 text-[10.5px] font-semibold',
              inMore ? 'text-primary' : 'text-muted',
            )}
          >
            <Ellipsis className="size-5" />
            More
          </button>
        </div>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen} title="More">
        <div className="grid grid-cols-2 gap-3">
          {moreNav.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMoreOpen(false)}
              className="card card-hover flex flex-col items-center gap-2 p-4 text-center text-xs font-semibold text-navy"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-primary-50 text-primary">
                <Icon className="size-5" />
              </span>
              {label}
            </Link>
          ))}
        </div>
        <InstallButton variant="soft" size="md" className="mt-4 w-full" label="Install AZONE on this phone" />
      </Dialog>
    </>
  )
}

/** Dark mode only covers the signed-in app: the class is removed again when leaving it (landing/login stay light). */
function useApplyTheme() {
  const theme = useTheme((s) => s.theme)
  useEffect(() => {
    applyTheme(theme, true)
    // Always print in light colours (e.g. payslip PDFs), then restore
    const beforePrint = () => document.documentElement.classList.remove('dark')
    const afterPrint = () => document.documentElement.classList.toggle('dark', theme === 'dark')
    window.addEventListener('beforeprint', beforePrint)
    window.addEventListener('afterprint', afterPrint)
    return () => {
      window.removeEventListener('beforeprint', beforePrint)
      window.removeEventListener('afterprint', afterPrint)
    }
  }, [theme])
  useEffect(() => {
    return () => applyTheme('light', false)
  }, [])
}

function ThemeToggle() {
  const theme = useTheme((s) => s.theme)
  const dark = theme === 'dark'
  const icon = 'absolute inset-0 m-auto size-[18px] transition-all duration-300 ease-out'

  return (
    <button
      type="button"
      onClick={(e) => toggleThemeFromElement(e.currentTarget)}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="relative size-9 shrink-0 rounded-full text-ink transition-colors hover:bg-primary-50 hover:text-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-100 dark:text-white dark:hover:bg-white/15 dark:hover:text-white dark:focus-visible:ring-white/25"
    >
      <Sun
        className={cn(icon, 'text-amber-400', dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0')}
        aria-hidden="true"
      />
      <Moon
        className={cn(icon, dark ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100')}
        aria-hidden="true"
      />
    </button>
  )
}

/** Solid house with chimney and door cut-out (lucide's House turns into a blob when filled). viewBox is trimmed to the shape so it sits on the text baseline. */
function HomeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="1.8 3.2 20.4 17.8" fill="currentColor" aria-hidden className={className}>
      <path d="M12 3.2 1.8 12h2.7v8.3a.7.7 0 0 0 .7.7H10v-5.5h4V21h4.8a.7.7 0 0 0 .7-.7V12h2.7L18 8.4V4.5h-2.5v1.8z" />
    </svg>
  )
}
