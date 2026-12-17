import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  Film,
  LayoutGrid,
  LayoutList,
  List,
  Megaphone,
  MessageCircle,
  MessageCircleQuestion,
  PartyPopper,
  Pin,
  Search,
  Settings,
  ThumbsUp,
  X,
} from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState, Skeleton } from '@/components/ui/Misc'
import {
  AnnouncementBanner,
  AnnouncementCard,
  AnnouncementHeroCard,
  bannerGradient,
} from '@/components/shared/AnnouncementCard'
import { AnnouncementCommentsSheet } from '@/components/shared/AnnouncementComments'
import { useAnnouncements } from '@/services/queries'
import type { Announcement, AnnouncementCategory } from '@/services/types'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'
import { useAnnouncementReads } from '@/store/announcements'
import { useDetailCrumb } from '@/store/breadcrumb'

type FilterTab = 'All' | AnnouncementCategory | 'Saved'
type ViewMode = 'reels' | 'updates'

const filterTabs: FilterTab[] = ['All', 'HR', 'General', 'Policy', 'Event', 'Saved']

const categoryIcon: Record<AnnouncementCategory, typeof FileText> = {
  HR: CalendarDays,
  General: Settings,
  Policy: FileText,
  Event: PartyPopper,
}

const desktopCategoryMeta: Record<AnnouncementCategory, { bar: string; pill: string; dot: string }> = {
  HR: { bar: 'bg-warning', pill: 'bg-warning-50 text-warning', dot: 'bg-warning' },
  General: { bar: 'bg-success', pill: 'bg-success-50 text-success', dot: 'bg-success' },
  Policy: { bar: 'bg-violet', pill: 'bg-violet-50 text-violet', dot: 'bg-violet' },
  Event: { bar: 'bg-danger', pill: 'bg-danger-50 text-danger', dot: 'bg-danger' },
}

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

export function AnnouncementsPage() {
  const isDesktop = useIsDesktop()
  const { id: focusId } = useParams()
  const navigate = useNavigate()
  const { data, isLoading } = useAnnouncements()
  const [mode, setMode] = useState<ViewMode>('reels')
  const [desktopView, setDesktopView] = useState<'cards' | 'list'>('cards')
  const [filter, setFilter] = useState<FilterTab>('All')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [search, setSearch] = useState('')

  // Quick-read full memo dialog (used by Reels "Read full" / "Details" button)
  const [openAnnouncement, setOpenAnnouncement] = useState<Announcement | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [commentsTarget, setCommentsTarget] = useState<Announcement | null>(null)
  const [commentsOpen, setCommentsOpen] = useState(false)

  const openCommentsFor = (item: Announcement) => {
    markRead(item.id)
    setCommentsTarget(item)
    setCommentsOpen(true)
  }

  const readIds = useAnnouncementReads((s) => s.readIds)
  const savedIds = useAnnouncementReads((s) => s.savedIds ?? [])
  const notedIds = useAnnouncementReads((s) => s.notedIds ?? [])
  const markRead = useAnnouncementReads((s) => s.markRead)
  const markAllRead = useAnnouncementReads((s) => s.markAllRead)
  const toggleSaved = useAnnouncementReads((s) => s.toggleSaved)
  const toggleNoted = useAnnouncementReads((s) => s.toggleNoted)

  const readSet = useMemo(() => new Set(readIds), [readIds])
  const savedSet = useMemo(() => new Set(savedIds), [savedIds])
  const notedSet = useMemo(() => new Set(notedIds), [notedIds])

  const all = data ?? []
  const focusedItem = useMemo(() => (focusId ? all.find((a) => a.id === focusId) ?? null : null), [all, focusId])
  useDetailCrumb(focusedItem?.title)

  // Deep-linking to /app/announcements/:id jumps directly to that Reel on mobile, or opens its quick-read modal on desktop
  const handledFocusRef = useRef<string | null>(null)
  useEffect(() => {
    if (!focusId || !all.length) return
    if (handledFocusRef.current === focusId) return
    const target = all.find((a) => a.id === focusId)
    if (!target) return
    handledFocusRef.current = focusId
    setFilter('All')
    setUnreadOnly(false)
    setSearch('')
    if (isDesktop) {
      markRead(target.id)
      setOpenAnnouncement(target)
      setDialogOpen(true)
    } else {
      setMode('reels')
    }
  }, [focusId, all, isDesktop, markRead])

  useEffect(() => {
    if (!focusId) handledFocusRef.current = null
  }, [focusId])

  const counts = useMemo(() => {
    const map: Record<FilterTab, number> = {
      All: all.length,
      HR: 0,
      General: 0,
      Policy: 0,
      Event: 0,
      Saved: 0,
    }
    for (const a of all) {
      map[a.category] += 1
      if (savedSet.has(a.id)) map.Saved += 1
    }
    return map
  }, [all, savedSet])

  const unreadCount = useMemo(() => all.filter((a) => !readSet.has(a.id)).length, [all, readSet])

  const items = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter((a) => {
      if (filter === 'Saved' && !savedSet.has(a.id)) return false
      if (filter !== 'All' && filter !== 'Saved' && a.category !== filter) return false
      if (unreadOnly && readSet.has(a.id)) return false
      if (!q) return true
      return `${a.title} ${a.body} ${a.author} ${a.category}`.toLowerCase().includes(q)
    })
  }, [all, filter, unreadOnly, readSet, savedSet, search])

  const hasFilters = filter !== 'All' || unreadOnly || Boolean(search.trim())
  const featured = !hasFilters && items.length > 0 ? items[0] : null
  const gridItems = featured ? items.slice(1) : items

  const openFullMemo = (item: Announcement) => {
    markRead(item.id)
    setOpenAnnouncement(item)
    setDialogOpen(true)
  }

  const openIdx = openAnnouncement ? items.findIndex((x) => x.id === openAnnouncement.id) : -1
  const prevAnnouncement = openIdx > 0 ? items[openIdx - 1] : null
  const nextAnnouncement = openIdx >= 0 && openIdx < items.length - 1 ? items[openIdx + 1] : null

  const quickReadDialog = (
    <Dialog
      open={dialogOpen}
      onOpenChange={setDialogOpen}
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
                onClick={() => prevAnnouncement && openFullMemo(prevAnnouncement)}
                aria-label="Previous announcement"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-ink transition hover:border-primary/45 hover:text-primary disabled:opacity-35"
              >
                <ChevronLeft className="size-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={!nextAnnouncement}
                onClick={() => nextAnnouncement && openFullMemo(nextAnnouncement)}
                aria-label="Next announcement"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-ink transition hover:border-primary/45 hover:text-primary disabled:opacity-35"
              >
                Next <ChevronRight className="size-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openCommentsFor(openAnnouncement)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink transition hover:border-primary/40 hover:text-primary"
              >
                <MessageCircle className="size-3.5" />
                <span className="tabular-nums">{openAnnouncement.commentCount ?? 0}</span>
              </button>
              {isDesktop && (
                <>
                  <button
                    type="button"
                    onClick={() => toggleNoted(openAnnouncement.id)}
                    className={cn(
                      'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition',
                      notedSet.has(openAnnouncement.id)
                        ? 'border-success/40 bg-success-50 text-success'
                        : 'border-line bg-surface text-ink hover:border-primary/40 hover:text-primary',
                    )}
                  >
                    {notedSet.has(openAnnouncement.id) ? <Check className="size-3.5" /> : <ThumbsUp className="size-3.5" />}
                    {notedSet.has(openAnnouncement.id) ? 'Noted' : 'Got it'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSaved(openAnnouncement.id)}
                    className={cn(
                      'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition',
                      savedSet.has(openAnnouncement.id)
                        ? 'border-primary/40 bg-primary-50 text-primary'
                        : 'border-line bg-surface text-ink hover:border-primary/40 hover:text-primary',
                    )}
                  >
                    <Bookmark className={cn('size-3.5', savedSet.has(openAnnouncement.id) && 'fill-current')} />
                    {savedSet.has(openAnnouncement.id) ? 'Saved' : 'Save'}
                  </button>
                </>
              )}
              {!isDesktop && mode !== 'reels' && (
                <Button
                  size="sm"
                  onClick={() => {
                    setDialogOpen(false)
                    navigate(`/app/announcements/${openAnnouncement.id}`, { replace: true })
                    setMode('reels')
                  }}
                >
                  <Film className="size-3.5" /> View in Reels
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>
                Close
              </Button>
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
    const pinnedCount = all.filter((a) => a.pinned).length
    return (
      <div className="space-y-4">
        {/* APAY-Style Executive Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Company Updates</p>
            <h1 className="mt-0.5 text-[26px] font-extrabold tracking-tight text-navy">Announcements</h1>
            <p className="mt-0.5 text-[13px] text-muted">
              Official HR memos, policy updates, and company-wide notices synced from APAY.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" className="h-9.5 px-3.5 text-xs" onClick={() => markAllRead(all.map((a) => a.id))}>
                <CheckCheck className="size-3.5" /> Mark all read ({unreadCount})
              </Button>
            )}
          </div>
        </div>

        {/* 4-Stat Hairline Summary Strip (matching APAY Announcements) */}
        <div className="card grid grid-cols-4 divide-x divide-line overflow-hidden">
          <div className="px-4 py-3">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <Megaphone className="size-3.5 text-primary" /> Total posts
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">{all.length}</p>
          </div>
          <div className={cn('px-4 py-3', unreadCount > 0 && 'bg-primary-50/45')}>
            <p
              className={cn(
                'flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider uppercase',
                unreadCount > 0 ? 'text-primary' : 'text-muted',
              )}
            >
              <CheckCheck className="size-3.5" /> Unread
            </p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className={cn('text-lg font-extrabold tracking-tight tabular-nums', unreadCount > 0 ? 'text-primary' : 'text-navy')}>
                {unreadCount}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => setUnreadOnly((v) => !v)}
                  className="text-[11px] font-semibold text-primary hover:underline"
                >
                  {unreadOnly ? 'Show all' : 'Filter unread →'}
                </button>
              )}
            </div>
          </div>
          <div className="px-4 py-3">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <Pin className="size-3.5 text-warning" /> Pinned
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-navy tabular-nums">{pinnedCount}</p>
          </div>
          <div className="px-4 py-3">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-muted uppercase">
              <Bookmark className="size-3.5 text-violet" /> Saved
            </p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-lg font-extrabold tracking-tight text-navy tabular-nums">{counts.Saved}</span>
              {counts.Saved > 0 && (
                <button
                  type="button"
                  onClick={() => setFilter((f) => (f === 'Saved' ? 'All' : 'Saved'))}
                  className="text-[11px] font-semibold text-primary hover:underline"
                >
                  {filter === 'Saved' ? 'Show all' : 'View saved →'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Single-Row Unified Filter & Search Toolbar (matching APAY) */}
        <div className="card flex items-center justify-between gap-3 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-bg/60 p-0.5">
            {filterTabs.map((tab) => {
              const active = filter === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition',
                    active ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                  )}
                >
                  <span>{tab}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums',
                      active ? 'bg-primary-50 text-primary' : 'bg-surface text-muted',
                    )}
                  >
                    {counts[tab]}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => setUnreadOnly((v) => !v)}
                aria-pressed={unreadOnly}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition',
                  unreadOnly
                    ? 'border-primary/40 bg-primary-50/75 text-primary'
                    : 'border-line bg-surface text-ink hover:border-primary/40',
                )}
              >
                <span className="size-1.5 rounded-full bg-primary" />
                Unread only
              </button>
            )}

            <div className="inline-flex h-9 items-center rounded-xl border border-line bg-bg/60 p-0.5">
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
              <button
                type="button"
                onClick={() => setDesktopView('list')}
                aria-pressed={desktopView === 'list'}
                className={cn(
                  'inline-flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition',
                  desktopView === 'list' ? 'bg-surface text-primary shadow-2xs' : 'text-muted hover:text-navy',
                )}
              >
                <List className="size-3.5" /> List
              </button>
            </div>

            <div className="relative w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search announcements…"
                className="h-9 w-full rounded-xl border border-line bg-surface pr-7 pl-8.5 text-xs text-ink outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-muted hover:text-navy"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Content: Skeleton / Empty / Cards / Table */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="card space-y-3 p-5">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-12 w-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="card p-8 text-center">
            <EmptyState
              icon={filter === 'Saved' ? Bookmark : Megaphone}
              title={filter === 'Saved' ? 'No saved announcements' : 'No matching announcements'}
              description={
                filter === 'Saved'
                  ? 'Bookmark any announcement to keep it pinned here for quick reference.'
                  : 'Try clearing your search or switching category filters.'
              }
            />
            {hasFilters && (
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => {
                  setFilter('All')
                  setUnreadOnly(false)
                  setSearch('')
                }}
              >
                Reset filters
              </Button>
            )}
          </div>
        ) : desktopView === 'cards' ? (
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
            {items.map((a) => {
              const meta = desktopCategoryMeta[a.category]
              const Icon = categoryIcon[a.category]
              const unread = !readSet.has(a.id)
              const saved = savedSet.has(a.id)
              const noted = notedSet.has(a.id)
              return (
                <article
                  key={a.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
                >
                  <div className={cn('h-1 w-full', meta.bar)} />
                  {a.imageUrl && (
                    <button
                      type="button"
                      onClick={() => openFullMemo(a)}
                      className="block h-36 w-full overflow-hidden border-b border-line bg-[#06223d] focus:outline-none"
                    >
                      <img
                        src={a.imageUrl}
                        alt={a.title}
                        className={cn(
                          'h-full w-full transition duration-300 group-hover:scale-[1.03]',
                          a.imageMode === 'poster' ? 'object-contain' : 'object-cover',
                        )}
                      />
                    </button>
                  )}
                  <div className="flex flex-1 flex-col p-4.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold', meta.pill)}>
                          <Icon className="size-3" /> {a.category}
                        </span>
                        {a.pinned && (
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

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            markRead(a.id)
                            toggleNoted(a.id)
                          }}
                          title={noted ? 'Noted' : 'Mark as noted'}
                          className={cn(
                            'rounded-lg p-1.5 transition',
                            noted ? 'bg-success-50 text-success' : 'text-muted hover:bg-bg hover:text-navy',
                          )}
                        >
                          {noted ? <Check className="size-3.5" /> : <ThumbsUp className="size-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaved(a.id)}
                          title={saved ? 'Remove bookmark' : 'Save announcement'}
                          className={cn(
                            'rounded-lg p-1.5 transition',
                            saved ? 'bg-primary-50 text-primary' : 'text-muted hover:bg-bg hover:text-navy',
                          )}
                        >
                          <Bookmark className={cn('size-3.5', saved && 'fill-current')} />
                        </button>
                      </div>
                    </div>

                    <button type="button" onClick={() => openFullMemo(a)} className="mt-3 flex-1 text-left focus:outline-none">
                      <h3 className="line-clamp-2 text-[15px] leading-snug font-extrabold text-navy transition group-hover:text-primary">
                        {a.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed whitespace-pre-line text-muted">{a.body}</p>
                    </button>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar name={a.author} className="size-6.5 shrink-0 text-[9.5px] ring-2" />
                        <div className="min-w-0">
                          <p className="truncate text-[11.5px] font-semibold text-ink">{a.author}</p>
                          <p className="truncate text-[10.5px] text-muted">{formatDate(a.publishedAt, 'MMM d, yyyy')}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openCommentsFor(a)}
                          title="Comments"
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-bg/50 px-2 py-1 text-[11px] font-semibold text-muted transition hover:border-primary/45 hover:bg-primary-50/50 hover:text-primary tabular-nums"
                        >
                          <MessageCircle className="size-3" /> {a.commentCount ?? 0}
                        </button>
                        <button
                          type="button"
                          onClick={() => openFullMemo(a)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-bg/50 px-2.5 py-1 text-[11px] font-semibold text-navy transition hover:border-primary/45 hover:bg-primary-50/50 hover:text-primary"
                        >
                          Read <ArrowRight className="size-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full table-fixed border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-line bg-bg/60 text-[10.5px] font-bold tracking-wider text-muted uppercase">
                  <th className="w-[44%] py-3 pr-2 pl-4">Announcement</th>
                  <th className="w-[12%] px-2 py-3">Category</th>
                  <th className="w-[20%] px-2 py-3">Author &amp; Date</th>
                  <th className="w-[12%] px-2 py-3">Status</th>
                  <th className="w-[12%] py-3 pr-4 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((a) => {
                  const meta = desktopCategoryMeta[a.category]
                  const unread = !readSet.has(a.id)
                  const saved = savedSet.has(a.id)
                  return (
                    <tr
                      key={a.id}
                      onClick={() => openFullMemo(a)}
                      className="group cursor-pointer transition hover:bg-primary-50/35"
                    >
                      <td className="py-3 pr-2 pl-4">
                        <p className="truncate font-bold text-navy transition group-hover:text-primary">{a.title}</p>
                        <p className="truncate text-[11.5px] text-muted">{a.body}</p>
                      </td>
                      <td className="px-2 py-3">
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold', meta.pill)}>
                          <span className={cn('size-1.5 rounded-full', meta.dot)} />
                          {a.category}
                        </span>
                      </td>
                      <td className="px-2 py-3">
                        <p className="truncate text-xs font-semibold text-ink">{a.author}</p>
                        <p className="text-[11px] text-muted tabular-nums">{formatDate(a.publishedAt, 'MMM d, yyyy')}</p>
                      </td>
                      <td className="px-2 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                            unread ? 'bg-primary-50 text-primary' : 'bg-bg text-muted',
                          )}
                        >
                          <span className={cn('size-1.5 rounded-full', unread ? 'bg-primary' : 'bg-muted/60')} />
                          {unread ? 'Unread' : 'Read'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 pl-2 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => toggleSaved(a.id)}
                            title={saved ? 'Remove bookmark' : 'Save'}
                            className={cn(
                              'rounded-lg p-1.5 transition',
                              saved ? 'bg-primary-50 text-primary' : 'text-muted hover:bg-bg hover:text-navy',
                            )}
                          >
                            <Bookmark className={cn('size-3.5', saved && 'fill-current')} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openFullMemo(a)}
                            className="rounded-lg px-2 py-1 text-xs font-semibold text-primary hover:bg-primary-50"
                          >
                            Read
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {quickReadDialog}
        <AnnouncementCommentsSheet
          announcementId={commentsTarget?.id ?? null}
          title={commentsTarget?.title}
          initialCount={commentsTarget?.commentCount ?? 0}
          open={commentsOpen}
          onOpenChange={setCommentsOpen}
        />
      </div>
    )
  }

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Page Header & Category Strip (hidden on mobile when in Fullscreen Reels; floating overlay replaces it) */}
      <div className={cn('space-y-3.5 sm:space-y-4', mode === 'reels' && 'hidden lg:block')}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">Updates</h1>
              {unreadCount > 0 && (
                <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary tabular-nums">
                  {unreadCount} new
                </span>
              )}
            </div>
            <p className="hidden text-xs text-muted sm:block">Swipe through company reels or browse all announcements.</p>
          </div>

          <div className="flex items-center gap-1.5">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead(all.map((a) => a.id))}
                title="Mark all read"
                aria-label="Mark all read"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-muted shadow-2xs transition hover:border-primary/40 hover:text-primary"
              >
                <CheckCheck className="size-4" />
                <span className="hidden sm:inline">Mark all read</span>
              </button>
            )}

            <div className="inline-flex rounded-xl border border-line bg-surface p-0.5 shadow-2xs" role="tablist" aria-label="View mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'reels'}
                onClick={() => setMode('reels')}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition',
                  mode === 'reels' ? 'bg-primary text-white shadow-2xs' : 'text-muted hover:text-navy',
                )}
              >
                <Film className="size-3.5" /> Reels
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'updates'}
                onClick={() => setMode('updates')}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition',
                  mode === 'updates' ? 'bg-primary text-white shadow-2xs' : 'text-muted hover:text-navy',
                )}
              >
                <LayoutList className="size-3.5" /> Updates
              </button>
            </div>
          </div>
        </div>

        {/* Clean Single-Row Category Strip — all 6 tabs visible with zero horizontal scrolling */}
        <div className="grid grid-cols-6 gap-1 rounded-2xl border border-line bg-surface p-1 shadow-2xs sm:inline-flex sm:w-auto sm:gap-1">
          {filterTabs.map((tab) => {
            const active = filter === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  'inline-flex h-8 items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-bold transition sm:px-3 sm:text-xs',
                  active
                    ? 'bg-navy text-surface shadow-2xs'
                    : 'text-muted hover:bg-bg hover:text-navy',
                )}
              >
                {tab === 'Saved' && <Bookmark className={cn('hidden size-3 sm:inline', active && 'fill-current')} />}
                <span className="truncate">{tab}</span>
                {tab === 'Saved' && counts.Saved > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-1 text-[9.5px] tabular-nums',
                      active ? 'bg-surface/20 text-surface' : 'bg-primary-50 text-primary',
                    )}
                  >
                    {counts.Saved}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Extra Search + Unread bar in Updates mode */}
      {mode === 'updates' && (
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => setUnreadOnly((v) => !v)}
              aria-pressed={unreadOnly}
              className={cn(
                'inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition',
                unreadOnly
                  ? 'border-primary bg-primary-50 text-primary'
                  : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-navy',
              )}
            >
              <span className="size-2 rounded-full bg-primary" />
              Unread ({unreadCount})
            </button>
          )}

          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search announcements…"
              className="h-9.5 w-full rounded-xl border border-line bg-surface pr-8 pl-8.5 text-xs text-ink outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted hover:text-navy"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* REELS MODE: True Edge-to-Edge Fullscreen on Mobile (< lg), Centered Tall Frame on Desktop (lg+) */}
      {mode === 'reels' ? (
        <FullscreenAnnouncementReels
          items={items}
          focusId={focusId}
          isLoading={isLoading}
          filter={filter}
          counts={counts}
          unreadCount={unreadCount}
          readSet={readSet}
          savedSet={savedSet}
          notedSet={notedSet}
          onChangeMode={setMode}
          onChangeFilter={setFilter}
          onMarkRead={markRead}
          onMarkAllRead={() => markAllRead(all.map((a) => a.id))}
          onToggleSaved={toggleSaved}
          onToggleNoted={toggleNoted}
          onOpenComments={openCommentsFor}
          onOpenFull={openFullMemo}
        />
      ) : isLoading ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card rounded-2xl p-6 text-center">
          <EmptyState
            icon={filter === 'Saved' ? Bookmark : Megaphone}
            title={
              filter === 'Saved'
                ? 'No saved announcements'
                : hasFilters
                  ? 'No matching announcements'
                  : 'Nothing here yet'
            }
            description={
              filter === 'Saved'
                ? 'Tap the bookmark icon on any reel or announcement to save it here.'
                : hasFilters
                  ? 'Try clearing your search or category filter.'
                  : 'Company updates from HR will appear here.'
            }
          />
          {hasFilters && (
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => {
                setFilter('All')
                setUnreadOnly(false)
                setSearch('')
              }}
            >
              Show all announcements
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {featured && <AnnouncementHeroCard item={featured} unread={!readSet.has(featured.id)} />}

          {gridItems.length > 0 && (
            <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
              {gridItems.map((a) => (
                <AnnouncementCard key={a.id} item={a} unread={!readSet.has(a.id)} />
              ))}
            </div>
          )}
        </div>
      )}

      {quickReadDialog}
      <AnnouncementCommentsSheet
        announcementId={commentsTarget?.id ?? null}
        title={commentsTarget?.title}
        initialCount={commentsTarget?.commentCount ?? 0}
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
      />
    </div>
  )
}

/* ============================================================================
 * FULLSCREEN VERTICAL SNAP-SCROLLING REELS (TikTok / IG Reels Immersion)
 * Edge-to-edge between Topbar and BottomNav on mobile (< lg); centered card on desktop.
 * ============================================================================ */
function FullscreenAnnouncementReels({
  items,
  focusId,
  isLoading,
  filter,
  counts,
  unreadCount,
  readSet,
  savedSet,
  notedSet,
  onChangeMode,
  onChangeFilter,
  onMarkRead,
  onMarkAllRead,
  onToggleSaved,
  onToggleNoted,
  onOpenComments,
  onOpenFull,
}: {
  items: Announcement[]
  focusId?: string
  isLoading: boolean
  filter: FilterTab
  counts: Record<FilterTab, number>
  unreadCount: number
  readSet: Set<string>
  savedSet: Set<string>
  notedSet: Set<string>
  onChangeMode: (m: ViewMode) => void
  onChangeFilter: (f: FilterTab) => void
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
  onToggleSaved: (id: string) => void
  onToggleNoted: (id: string) => void
  onOpenComments: (item: Announcement) => void
  onOpenFull: (item: Announcement) => void
}) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [cleanView, setCleanView] = useState(false)
  const holdTimerRef = useRef<number | null>(null)
  const pointerOriginRef = useRef<{ x: number; y: number } | null>(null)

  const clearHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    pointerOriginRef.current = null
    setCleanView(false)
  }

  const startHold = (e: React.PointerEvent) => {
    // Don't hijack taps on interactive buttons or links
    if ((e.target as HTMLElement).closest('button, a')) return
    pointerOriginRef.current = { x: e.clientX, y: e.clientY }
    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current)
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null
      setCleanView(true)
    }, 160)
  }

  const moveHold = (e: React.PointerEvent) => {
    const origin = pointerOriginRef.current
    if (!origin) return
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 10) {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current)
        holdTimerRef.current = null
      }
    }
  }

  // Always restore overlays when finger lifts anywhere on the window or window loses focus
  useEffect(() => {
    if (!cleanView) return
    const release = () => clearHold()
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    window.addEventListener('touchend', release)
    window.addEventListener('touchcancel', release)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      window.removeEventListener('touchend', release)
      window.removeEventListener('touchcancel', release)
      window.removeEventListener('blur', release)
    }
  }, [cleanView])

  useEffect(() => () => {
    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current)
  }, [])

  // Scroll to the targeted announcement when linked via /app/announcements/:id, otherwise reset to top on filter changes
  useEffect(() => {
    const el = scrollerRef.current
    if (!items.length) {
      setActiveIdx(0)
      return
    }
    const targetIdx = focusId ? items.findIndex((a) => a.id === focusId) : -1
    if (targetIdx >= 0) {
      setActiveIdx(targetIdx)
      // Wait a frame so the scroller has laid out its snap height
      const raf = window.requestAnimationFrame(() => {
        if (el && el.clientHeight > 0) {
          el.scrollTo({ top: targetIdx * el.clientHeight, behavior: 'auto' })
        }
      })
      return () => window.cancelAnimationFrame(raf)
    }
    setActiveIdx(0)
    el?.scrollTo({ top: 0, behavior: 'auto' })
  }, [focusId, items.length, items[0]?.id, filter])

  // Auto-mark the active reel as read after a brief reading dwell (900ms)
  useEffect(() => {
    const active = items[activeIdx]
    if (!active || readSet.has(active.id)) return
    const t = window.setTimeout(() => onMarkRead(active.id), 900)
    return () => window.clearTimeout(t)
  }, [activeIdx, items, readSet, onMarkRead])

  const handleScroll = () => {
    const el = scrollerRef.current
    if (!el || el.clientHeight <= 0) return
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / el.clientHeight)))
    if (idx !== activeIdx) setActiveIdx(idx)
  }

  const goTo = (idx: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, idx))
    const el = scrollerRef.current
    if (!el) return
    el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' })
    setActiveIdx(clamped)
  }

  const activeItem = items[activeIdx] ?? null

  return (
    <div className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+3.75rem)] bottom-[calc(env(safe-area-inset-bottom)+4rem)] z-30 flex flex-col bg-[#06223d] lg:static lg:inset-auto lg:z-auto lg:grid lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:bg-transparent">
      {/* Dedicated Non-Overlapping Control Bar (white in light mode, deep ocean in dark mode; toggle pinned on right) */}
      <div className="shrink-0 border-b border-line bg-surface px-3.5 pt-2.5 pb-2.5 lg:hidden dark:border-white/10 dark:bg-[#06223d]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight text-navy dark:text-white">Updates</h1>
            {items.length > 0 && (
              <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary tabular-nums dark:bg-white/12 dark:text-white/90 dark:ring-1 dark:ring-white/15">
                {activeIdx + 1}/{items.length}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                aria-label="Mark all read"
                title="Mark all read"
                className="inline-flex h-9 items-center justify-center rounded-xl border border-line bg-surface px-2.5 text-xs font-bold text-muted shadow-2xs transition hover:border-primary/40 hover:text-primary dark:border-transparent dark:bg-white/10 dark:text-white dark:ring-1 dark:ring-white/15 dark:hover:bg-white/20"
              >
                <CheckCheck className="size-4" />
              </button>
            )}

            {/* Reels | Updates Switcher — pinned on right, matching Updates mode position */}
            <div
              className="inline-flex rounded-xl border border-line bg-bg p-0.5 dark:border-transparent dark:bg-white/10 dark:ring-1 dark:ring-white/15"
              role="tablist"
              aria-label="View mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected
                onClick={() => onChangeMode('reels')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-extrabold text-white shadow-2xs dark:bg-white dark:text-[#06223d]"
              >
                <Film className="size-3.5" /> Reels
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={false}
                onClick={() => onChangeMode('updates')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-muted transition hover:text-navy dark:text-white/80 dark:hover:text-white"
              >
                <LayoutList className="size-3.5" /> Updates
              </button>
            </div>
          </div>
        </div>

        {/* All 6 Category Filters Visible in One Clean Row (No Scrolling, No Clipping) */}
        <div className="mt-2.5 grid grid-cols-6 gap-1">
          {filterTabs.map((tab) => {
            const active = filter === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onChangeFilter(tab)}
                className={cn(
                  'inline-flex h-7 items-center justify-center gap-0.5 rounded-full px-1 text-[11px] font-bold transition',
                  active
                    ? 'bg-navy text-surface shadow-2xs dark:bg-white dark:text-[#06223d]'
                    : 'bg-bg text-muted hover:text-navy dark:bg-white/10 dark:text-white/80 dark:hover:bg-white/18 dark:hover:text-white',
                )}
              >
                <span className="truncate">{tab}</span>
                {tab === 'Saved' && counts.Saved > 0 && (
                  <span
                    className={cn(
                      'size-1.5 shrink-0 rounded-full',
                      active ? 'bg-sky-300 dark:bg-[#0b4a7d]' : 'bg-primary dark:bg-sky-300',
                    )}
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Reel Viewport Area (fills 100% of remaining mobile screen; left column on laptop) */}
      <div className="relative min-h-0 flex-1 lg:min-w-0">
        {/* Subtle Vertical Progress Rail on Right Edge (Mobile) */}
        {items.length > 1 && (
          <div
            aria-hidden
            className={cn(
              'pointer-events-none absolute top-1/2 right-1.5 z-20 flex -translate-y-1/2 flex-col gap-1 transition-opacity duration-200 lg:hidden',
              cleanView && 'opacity-0',
            )}
          >
            {items.map((c, idx) => (
              <span
                key={c.id}
                className={cn(
                  'w-1 rounded-full transition-all duration-300',
                  idx === activeIdx ? 'h-5 bg-white shadow-xs' : 'h-1.5 bg-white/35',
                )}
              />
            ))}
          </div>
        )}

        {/* Main Vertical Snap-Scrolling Container */}
        {isLoading ? (
          <div className="flex h-full items-center justify-center bg-gradient-to-b from-[#06223d] via-[#0b4a7d] to-[#11649d] lg:h-[calc(100dvh-16rem)] lg:min-h-[520px] lg:rounded-[28px]">
            <span className="size-8 animate-spin rounded-full border-3 border-white/25 border-t-white" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-[#06223d] via-[#0b4a7d] to-[#11649d] px-6 text-center text-white lg:h-[calc(100dvh-16rem)] lg:min-h-[520px] lg:rounded-[28px]">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              {filter === 'Saved' ? <Bookmark className="size-6" /> : <Megaphone className="size-6" />}
            </span>
            <h2 className="mt-4 text-lg font-extrabold text-white">
              {filter === 'Saved' ? 'No saved reels yet' : `No ${filter} updates`}
            </h2>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-sky-100/80">
              {filter === 'Saved'
                ? 'Tap the Save button on any announcement reel to bookmark it here.'
                : 'Try switching back to All to browse all company announcements.'}
            </p>
            {filter !== 'All' && (
              <button
                type="button"
                onClick={() => onChangeFilter('All')}
                className="mt-4 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#06223d] shadow-sm"
              >
                Show all reels
              </button>
            )}
          </div>
        ) : (
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto lg:h-[calc(100dvh-16rem)] lg:min-h-[520px] lg:max-h-[700px] lg:rounded-[28px] lg:shadow-lift"
          >
            {items.map((item, idx) => {
              const Icon = categoryIcon[item.category]
              const unread = !readSet.has(item.id)
              const saved = savedSet.has(item.id)
              const noted = notedSet.has(item.id)
              const paragraphs = item.body.split('\n\n').filter(Boolean)
              const isLong = item.body.length > 260 || paragraphs.length > 2
              const isPoster = Boolean(item.imageUrl && item.imageMode === 'poster')
              const hasBg = Boolean(item.imageUrl && item.imageMode !== 'poster')

              return (
                <article
                  key={item.id}
                  onPointerDown={startHold}
                  onPointerMove={moveHold}
                  onPointerUp={clearHold}
                  onPointerCancel={clearHold}
                  onPointerLeave={clearHold}
                  onContextMenu={(e) => {
                    if (item.imageUrl) e.preventDefault()
                  }}
                  className={cn(
                    'relative flex h-full w-full shrink-0 snap-start snap-always flex-col justify-between overflow-hidden bg-gradient-to-b px-5 pt-5 pb-7 text-white select-none [-webkit-touch-callout:none] sm:px-6',
                    !item.imageUrl && bannerGradient[item.category],
                    item.imageUrl && 'bg-[#06223d]',
                  )}
                >
                  {/* Full-Bleed Edge-to-Edge Image (Poster & Background both fill all sides cleanly) */}
                  {hasBg || isPoster ? (
                    <>
                      <img
                        src={item.imageUrl!}
                        alt={item.title}
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
                      />
                      <span
                        aria-hidden
                        className={cn(
                          'pointer-events-none absolute inset-0 bg-gradient-to-b transition-opacity duration-200',
                          hasBg
                            ? 'from-black/55 via-black/45 to-black/80'
                            : 'from-black/45 via-transparent to-black/75',
                          cleanView && 'opacity-0',
                        )}
                      />
                    </>
                  ) : (
                    <>
                      <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -top-20 -right-14 size-64 rounded-full bg-sky-300/20 blur-3xl"
                      />
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -bottom-24 -left-16 size-60 rounded-full bg-black/25 blur-2xl"
                      />
                      <Icon aria-hidden className="pointer-events-none absolute top-16 -right-6 size-48 text-white/[0.06]" />
                    </>
                  )}

                  {/* Top Reel Badges (fade out while press-and-holding to reveal full image) */}
                  <div
                    className={cn(
                      'relative flex items-center justify-between gap-2 transition-opacity duration-200',
                      cleanView && 'pointer-events-none opacity-0',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-[11px] font-bold text-white ring-1 ring-white/25 backdrop-blur-md">
                        <Icon className="size-3.5" /> {item.category}
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-bold text-white ring-1 ring-white/20 backdrop-blur-md">
                          <Pin className="size-3 text-amber-300" /> Pinned
                        </span>
                      )}
                      {unread && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-[#06223d]">
                          <span className="size-1.5 animate-pulse rounded-full bg-[#0b4a7d]" /> NEW
                        </span>
                      )}
                    </div>

                    {/* Counter shown here on desktop (mobile shows it in the header bar above) */}
                    <span className="hidden shrink-0 rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-bold text-white/90 tabular-nums backdrop-blur-sm lg:inline-flex">
                      {idx + 1} / {items.length}
                    </span>
                  </div>

                  {/* Center / Lower Story Content + Right-Side Employee Action Rail */}
                  <div
                    className={cn(
                      'relative mt-auto flex items-end justify-between gap-3 py-3 pr-2 transition-opacity duration-200 lg:pr-0',
                      cleanView && 'pointer-events-none opacity-0',
                    )}
                  >
                    {isPoster ? (
                      <div className="min-w-0 flex-1 space-y-1 pb-1">
                        <h2 className="line-clamp-2 text-[22px] leading-snug font-extrabold tracking-tight text-white drop-shadow-sm">
                          {item.title}
                        </h2>
                        {paragraphs[0] && (
                          <p className="line-clamp-2 text-[13.5px] leading-relaxed text-white/90 drop-shadow-2xs">
                            {paragraphs[0]}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="min-w-0 flex-1 space-y-3 py-1">
                        <p className="text-xs font-semibold tracking-wide text-sky-100/85">
                          {formatDate(item.publishedAt, 'MMMM d, yyyy')}
                        </p>
                        <h2 className="text-[26px] leading-[1.16] font-extrabold tracking-tight text-white drop-shadow-2xs sm:text-[30px]">
                          {item.title}
                        </h2>

                        <div className="space-y-2.5 text-[14.5px] leading-relaxed text-white/95">
                          {paragraphs.slice(0, 2).map((p, i) => (
                            <p key={i} className={cn('whitespace-pre-line', i === 1 && 'line-clamp-4')}>
                              {p}
                            </p>
                          ))}
                        </div>

                        {isLong && (
                          <button
                            type="button"
                            onClick={() => onOpenFull(item)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3.5 py-1.5 text-xs font-bold text-white ring-1 ring-white/25 backdrop-blur-md transition hover:bg-white/25"
                          >
                            Read full announcement <ArrowRight className="size-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Vertical Employee Action Rail (Noted / Comment / Save / Ask HR) */}
                    <div className="flex shrink-0 flex-col items-center gap-3 pb-1">
                      <button
                        type="button"
                        onClick={() => {
                          onMarkRead(item.id)
                          onToggleNoted(item.id)
                        }}
                        aria-label={noted ? 'Remove acknowledgement' : 'Acknowledge announcement'}
                        aria-pressed={noted}
                        className="flex flex-col items-center gap-1 text-white/95 transition active:scale-90"
                      >
                        <span
                          className={cn(
                            'flex size-11 items-center justify-center rounded-full ring-1 backdrop-blur-md transition',
                            noted
                              ? 'bg-emerald-400 text-[#06223d] ring-emerald-300'
                              : 'bg-black/30 text-white ring-white/25 hover:bg-black/45',
                          )}
                        >
                          {noted ? <Check className="size-5 stroke-[2.75]" /> : <ThumbsUp className="size-4.5" />}
                        </span>
                        <span className="text-[10.5px] font-semibold drop-shadow-2xs">{noted ? 'Noted' : 'Got it'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenComments(item)}
                        aria-label={`Comments (${item.commentCount ?? 0})`}
                        className="flex flex-col items-center gap-1 text-white/95 transition active:scale-90"
                      >
                        <span className="flex size-11 items-center justify-center rounded-full bg-black/30 text-white ring-1 ring-white/25 backdrop-blur-md transition hover:bg-black/45">
                          <MessageCircle className="size-4.5" />
                        </span>
                        <span className="text-[10.5px] font-semibold tabular-nums drop-shadow-2xs">
                          {(item.commentCount ?? 0) > 0 ? item.commentCount : 'Comment'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSaved(item.id)}
                        aria-label={saved ? 'Remove bookmark' : 'Save announcement'}
                        aria-pressed={saved}
                        className="flex flex-col items-center gap-1 text-white/95 transition active:scale-90"
                      >
                        <span
                          className={cn(
                            'flex size-11 items-center justify-center rounded-full ring-1 backdrop-blur-md transition',
                            saved ? 'bg-white text-[#06223d] ring-white' : 'bg-black/30 text-white ring-white/25 hover:bg-black/45',
                          )}
                        >
                          <Bookmark className={cn('size-4.5', saved && 'fill-current')} />
                        </span>
                        <span className="text-[10.5px] font-semibold drop-shadow-2xs">{saved ? 'Saved' : 'Save'}</span>
                      </button>

                      <Link
                        to={`/app/ask?q=${encodeURIComponent(`Question about "${item.title}": `)}`}
                        onClick={() => onMarkRead(item.id)}
                        aria-label="Ask HR about this announcement"
                        className="flex flex-col items-center gap-1 text-white/95 transition active:scale-90"
                      >
                        <span className="flex size-11 items-center justify-center rounded-full bg-black/30 text-white ring-1 ring-white/25 backdrop-blur-md transition hover:bg-black/45">
                          <MessageCircleQuestion className="size-5" />
                        </span>
                        <span className="text-[10.5px] font-semibold drop-shadow-2xs">Ask HR</span>
                      </Link>
                    </div>
                  </div>

                  {/* Bottom Frosted Author Dock + Swipe Up Hint */}
                  <div
                    className={cn(
                      'relative space-y-2.5 transition-opacity duration-200',
                      cleanView && 'pointer-events-none opacity-0',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/12 p-2.5 ring-1 ring-white/20 backdrop-blur-md">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={item.author} className="size-8 shrink-0 text-[10px] ring-2 ring-white/30" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-white">{item.author}</p>
                          <p className="truncate text-[10.5px] text-sky-100/80">
                            {formatDate(item.publishedAt, 'MMM d, yyyy')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenFull(item)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#06223d] shadow-xs transition hover:scale-105"
                      >
                        Details <ArrowRight className="size-3.5" />
                      </button>
                    </div>

                    {idx < items.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => goTo(idx + 1)}
                        className="mx-auto flex items-center gap-1 text-[11px] font-semibold text-white/80 transition hover:text-white"
                      >
                        <span>Swipe up for next</span>
                        <ChevronDown className="size-3.5 animate-bounce" />
                      </button>
                    ) : (
                      <p className="text-center text-[11px] font-medium text-white/65">You&apos;ve reached the end of updates</p>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {/* Desktop Stepper Controls (inside left column wrapper — moved below scroller) */}
      {items.length > 1 && (
        <div className="mt-3 hidden items-center justify-between gap-2 px-1 lg:col-start-1 lg:row-start-2 lg:mt-0 lg:flex">
          <div className="flex items-center gap-1.5">
            {items.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Jump to reel ${idx + 1}`}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  idx === activeIdx ? 'w-6 bg-primary' : 'w-1.5 bg-line hover:bg-muted',
                )}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={activeIdx === 0}
              onClick={() => goTo(activeIdx - 1)}
              aria-label="Previous reel"
              className="inline-flex size-8 items-center justify-center rounded-xl border border-line bg-surface text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary disabled:opacity-35"
            >
              <ChevronUp className="size-4" />
            </button>
            <button
              type="button"
              disabled={activeIdx === items.length - 1}
              onClick={() => goTo(activeIdx + 1)}
              aria-label="Next reel"
              className="inline-flex size-8 items-center justify-center rounded-xl border border-line bg-surface text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary disabled:opacity-35"
            >
              <ChevronDown className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Laptop-Only Split Panel: Full Memo Reader + Clickable Playlist Queue */}
      {activeItem && (
        <aside className="hidden min-w-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex">
          {/* Full Unabridged Active Memo Card */}
          <div className="card overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={activeItem.author} className="size-9 shrink-0 text-xs ring-1" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy">{activeItem.author}</p>
                  <p className="text-xs text-muted">
                    {activeItem.category} · Published {formatDate(activeItem.publishedAt, 'MMMM d, yyyy')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenComments(activeItem)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
              >
                <MessageCircle className="size-3.5" /> Comments ({activeItem.commentCount ?? 0})
              </button>
            </div>

            <div className="space-y-3 p-6">
              <h3 className="text-xl font-extrabold tracking-tight text-navy">{activeItem.title}</h3>
              <div className="max-h-[260px] space-y-3 overflow-y-auto pr-1 text-sm leading-relaxed text-ink">
                {activeItem.body.split('\n\n').map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Clickable Up-Next Playlist */}
          <div className="card overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <p className="text-xs font-extrabold tracking-wider text-muted uppercase">
                Queue ({items.length})
              </p>
              <span className="text-xs font-semibold text-primary tabular-nums">
                Reel {activeIdx + 1} of {items.length}
              </span>
            </div>
            <div className="max-h-[260px] divide-y divide-line overflow-y-auto">
              {items.map((item, idx) => {
                const isCurrent = idx === activeIdx
                const unread = !readSet.has(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    className={cn(
                      'flex w-full items-center gap-3 px-5 py-3 text-left transition',
                      isCurrent ? 'bg-primary-50/75' : 'hover:bg-bg/70',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums',
                        isCurrent ? 'bg-primary text-white' : 'bg-bg text-muted',
                      )}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn('truncate text-sm', isCurrent ? 'font-extrabold text-primary' : 'font-semibold text-navy')}>
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {item.category} · {item.author} · {formatDate(item.publishedAt, 'MMM d')}
                      </p>
                    </div>
                    {unread && <span className="size-2 shrink-0 rounded-full bg-primary" />}
                  </button>
                )
              })}
            </div>
          </div>
        </aside>
      )}
    </div>
  )
}

