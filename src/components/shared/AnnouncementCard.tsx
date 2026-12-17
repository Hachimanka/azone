import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, ChevronRight, FileText, PartyPopper, Pin, Settings } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import type { Announcement, AnnouncementCategory } from '@/services/types'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'

const categoryStyle: Record<AnnouncementCategory, { tone: BadgeTone; icon: typeof FileText }> = {
  HR: { tone: 'primary', icon: CalendarDays },
  General: { tone: 'success', icon: Settings },
  Policy: { tone: 'violet', icon: FileText },
  Event: { tone: 'warning', icon: PartyPopper },
}

export const announcementTone = (category: AnnouncementCategory) => categoryStyle[category].tone

/** Per-category accent: top stripe + icon tile, matching the badge colour. */
export const categoryAccent: Record<AnnouncementCategory, { stripe: string; tile: string; dot: string }> = {
  HR: { stripe: 'bg-primary', tile: 'bg-primary-50 text-primary', dot: 'bg-primary' },
  General: { stripe: 'bg-success', tile: 'bg-success-50 text-success', dot: 'bg-success' },
  Policy: { stripe: 'bg-violet', tile: 'bg-violet-50 text-violet', dot: 'bg-violet' },
  Event: { stripe: 'bg-warning', tile: 'bg-warning-50 text-warning', dot: 'bg-warning' },
}

/** Links to the detail page, or calls `onOpen` instead when given (e.g. to show it in a dialog). */
export function AnnouncementCard({
  item,
  onOpen,
  compact,
  unread,
}: {
  item: Announcement
  onOpen?: (item: Announcement) => void
  compact?: boolean
  unread?: boolean
}) {
  const { tone, icon: Icon } = categoryStyle[item.category]
  const accent = categoryAccent[item.category]
  const className = cn(
    'card card-hover group relative flex flex-col overflow-hidden text-left',
    compact ? 'py-3 pr-3 pl-4 sm:p-4' : 'p-4.5 sm:p-5',
  )

  const content = compact ? (
    <CompactContent item={item} unread={unread} />
  ) : (
    <>
      <span aria-hidden className={cn('absolute inset-x-0 top-0 h-1', accent.stripe)} />

      {item.imageUrl && (
        <div className="-mx-4.5 -mt-4.5 mb-3.5 h-36 overflow-hidden border-b border-line bg-[#06223d] sm:-mx-5 sm:-mt-5">
          <img
            src={item.imageUrl}
            alt={item.title}
            className={cn('h-full w-full', item.imageMode === 'poster' ? 'object-contain' : 'object-cover')}
          />
        </div>
      )}

      <div className="flex items-start justify-between gap-3 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={tone} size="sm" className="normal-case">
            {item.category}
          </Badge>
          {item.pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning-50 px-2 py-0.5 text-[10px] font-bold text-warning">
              <Pin className="size-2.5" /> Pinned
            </span>
          )}
          {unread && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary">
              <span className="size-1.5 rounded-full bg-primary" /> New
            </span>
          )}
        </div>
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6',
            accent.tile,
          )}
        >
          <Icon className="size-4.5" />
        </span>
      </div>

      <h3 className="mt-3 line-clamp-2 text-[15px] leading-snug font-extrabold text-navy transition-colors group-hover:text-primary sm:text-base">
        {item.title}
      </h3>

      {item.excerpt && <p className="mt-2 line-clamp-3 flex-1 text-[13px] leading-relaxed text-muted">{item.excerpt}</p>}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={item.author} className="size-6 shrink-0 text-[9px] ring-1" />
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-semibold text-ink">{item.author}</p>
            <p className="truncate text-[10.5px] text-muted">{formatDate(item.publishedAt)}</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
          Read <ArrowRight className="hover-arrow size-3.5 transition-transform" />
        </span>
      </div>
    </>
  )

  return onOpen ? (
    <button type="button" onClick={() => onOpen(item)} className={className}>
      {content}
    </button>
  ) : (
    <Link to={`/app/announcements/${item.id}`} className={className}>
      {content}
    </Link>
  )
}

/** Tighter layout for narrow dashboard grids: horizontal row on phones, crisp card from `sm` up. */
function CompactContent({ item, unread }: { item: Announcement; unread?: boolean }) {
  const { tone, icon: Icon } = categoryStyle[item.category]
  const accent = categoryAccent[item.category]
  return (
    <>
      <span
        aria-hidden
        className={cn('absolute inset-y-0 left-0 w-1 sm:inset-x-0 sm:top-0 sm:bottom-auto sm:h-1 sm:w-auto', accent.stripe)}
      />

      {/* Phones: scannable horizontal row with excerpt preview */}
      <div className="flex items-start gap-3 sm:hidden">
        <span className={cn('mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl', accent.tile)}>
          <Icon className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Badge tone={tone} size="sm" className="normal-case">
              {item.category}
            </Badge>
            {item.pinned && <Pin className="size-3 shrink-0 text-warning" aria-label="Pinned" />}
            {unread && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-1.5 py-0.5 text-[9.5px] font-bold text-primary">
                <span className="size-1.5 rounded-full bg-primary" /> New
              </span>
            )}
            <span className="ml-auto shrink-0 text-[11px] font-medium text-muted">{formatDate(item.publishedAt, 'MMM d')}</span>
          </div>
          <h3 className="mt-1 line-clamp-2 text-[14px] leading-snug font-extrabold text-navy">{item.title}</h3>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted">{item.excerpt}</p>
        </div>
        <ChevronRight className="mt-2 size-4 shrink-0 text-muted group-hover:text-primary" />
      </div>

      {/* sm and up: balanced vertical card */}
      <div className="hidden flex-1 flex-col pt-0.5 sm:flex">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={tone} size="sm" className="normal-case">
              {item.category}
            </Badge>
            {item.pinned && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-warning-50 px-1.5 py-0.5 text-[9.5px] font-bold text-warning">
                <Pin className="size-2.5" /> Pinned
              </span>
            )}
            {unread && <span className="size-2 rounded-full bg-primary" title="Unread" />}
          </div>
          <span
            className={cn(
              'flex size-8.5 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6',
              accent.tile,
            )}
          >
            <Icon className="size-4" />
          </span>
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-[14.5px] leading-snug font-extrabold text-navy transition-colors group-hover:text-primary">
          {item.title}
        </h3>
        <p className="mt-1 text-[11px] font-medium text-muted">
          {formatDate(item.publishedAt)} · {item.author}
        </p>
        <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{item.excerpt}</p>

        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-primary">
          Read more <ArrowRight className="hover-arrow size-3.5 transition-transform" />
        </span>
      </div>
    </>
  )
}

/** Clean architectural gradients anchored to the Aznar Ocean brand palette. */
export const bannerGradient: Record<AnnouncementCategory, string> = {
  HR: 'from-[#06223d] via-[#0b4a7d] to-[#11649d]',
  General: 'from-[#082f33] via-[#0d5457] to-[#157571]',
  Policy: 'from-[#1f193b] via-[#342a63] to-[#4e3f8c]',
  Event: 'from-[#4f220e] via-[#803815] to-[#b0521a]',
}

/** Clean light-surface featured card (Apple / Notion style) for the #1 pinned/latest announcement. */
export function AnnouncementHeroCard({
  item,
  unread,
  onOpen,
}: {
  item: Announcement
  unread?: boolean
  onOpen?: (item: Announcement) => void
}) {
  const { tone } = categoryStyle[item.category]
  const accent = categoryAccent[item.category]
  const className =
    'card card-hover group relative block w-full overflow-hidden rounded-2xl p-4.5 text-left transition active:scale-[0.995] sm:p-5.5'

  const body = (
    <>
      <span aria-hidden className={cn('absolute inset-x-0 top-0 h-[3px]', accent.stripe)} />

      {item.imageUrl && (
        <div className="-mx-4.5 -mt-4.5 mb-3.5 h-44 overflow-hidden border-b border-line bg-[#06223d] sm:-mx-5.5 sm:-mt-5.5">
          <img
            src={item.imageUrl}
            alt={item.title}
            className={cn('h-full w-full', item.imageMode === 'poster' ? 'object-contain' : 'object-cover')}
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={tone} size="sm" className="normal-case">
            {item.category}
          </Badge>
          {item.pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-bg px-2 py-0.5 text-[10.5px] font-semibold text-muted">
              <Pin className="size-2.5 text-warning" /> Pinned
            </span>
          )}
          {unread && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary">
              <span className="size-1.5 rounded-full bg-primary" /> New
            </span>
          )}
        </div>
        <span className="shrink-0 text-[11.5px] font-medium text-muted">{formatDate(item.publishedAt, 'MMM d')}</span>
      </div>

      <h3 className="mt-2.5 text-[18px] leading-snug font-bold tracking-tight text-navy transition-colors group-hover:text-primary sm:text-[20px]">
        {item.title}
      </h3>
      {item.excerpt && (
        <p className="mt-1.5 line-clamp-3 text-[13.5px] leading-relaxed text-muted sm:line-clamp-2">{item.excerpt}</p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line/80 pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={item.author} className="size-6 shrink-0 text-[9px] ring-1" />
          <span className="truncate text-xs font-medium text-ink">{item.author}</span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
          Read <ArrowRight className="hover-arrow size-3.5 transition-transform" />
        </span>
      </div>
    </>
  )

  return onOpen ? (
    <button type="button" onClick={() => onOpen(item)} className={className}>
      {body}
    </button>
  ) : (
    <Link to={`/app/announcements/${item.id}`} className={className}>
      {body}
    </Link>
  )
}

/** Coloured header for the announcement dialog & detail page: supports custom background image when set. */
export function AnnouncementBanner({ item }: { item: Announcement }) {
  const Icon = categoryStyle[item.category].icon
  const hasBgImage = Boolean(item.imageUrl && item.imageMode !== 'poster')
  return (
    <div className={cn('relative overflow-hidden bg-gradient-to-br px-6 pt-6 pb-5 pr-14 text-white', bannerGradient[item.category])}>
      {hasBgImage ? (
        <>
          <img src={item.imageUrl!} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-black/35" />
        </>
      ) : (
        <>
          <span aria-hidden className="pointer-events-none absolute -top-12 -right-10 size-40 rounded-full bg-white/15 blur-sm" />
          <span aria-hidden className="pointer-events-none absolute -bottom-16 left-1/3 size-36 rounded-full bg-white/10" />
        </>
      )}

      <div className="relative flex flex-wrap items-center gap-2">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur-sm">
          <Icon className="size-5" />
        </span>
        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold ring-1 ring-white/30">{item.category}</span>
        {item.pinned && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold ring-1 ring-white/30">
            <Pin className="size-3" /> Pinned
          </span>
        )}
      </div>
      <h2 className="relative mt-3.5 text-xl leading-snug font-extrabold text-white sm:text-2xl">{item.title}</h2>
      <p className="relative mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-white/85 sm:text-sm">
        <CalendarDays className="size-3.5" />
        {formatDate(item.publishedAt, 'MMMM d, yyyy')}
        <span aria-hidden>·</span>
        {item.author}
      </p>
    </div>
  )
}
