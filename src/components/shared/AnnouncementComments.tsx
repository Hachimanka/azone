import { useEffect, useRef, useState } from 'react'
import * as RD from '@radix-ui/react-dialog'
import { formatDistanceToNowStrict } from 'date-fns'
import { MessageCircle, Send, Trash2, X } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Skeleton } from '@/components/ui/Misc'
import {
  useAddAnnouncementComment,
  useAnnouncementComments,
  useDeleteAnnouncementComment,
} from '@/services/queries'
import { useAuth } from '@/store/auth'
import { cn } from '@/lib/cn'

function timeAgo(iso: string) {
  try {
    return formatDistanceToNowStrict(new Date(iso), { addSuffix: true })
  } catch {
    return ''
  }
}

/** Shared comment list + composer used inside both the Reels bottom sheet and inline Detail card. */
function CommentsBody({
  announcementId,
  enabled = true,
  scrollClassName,
  autoFocusInput,
}: {
  announcementId: string
  enabled?: boolean
  scrollClassName?: string
  autoFocusInput?: boolean
}) {
  const employee = useAuth((s) => s.session?.employee)
  const comments = useAnnouncementComments(announcementId, enabled)
  const add = useAddAnnouncementComment(announcementId)
  const remove = useDeleteAnnouncementComment(announcementId)
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const list = comments.data ?? []

  useEffect(() => {
    if (autoFocusInput && enabled) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 180)
      return () => window.clearTimeout(t)
    }
  }, [autoFocusInput, enabled])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const body = text.trim()
    if (!body || add.isPending) return
    setText('')
    try {
      await add.mutateAsync(body)
      window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60)
    } catch {
      setText(body)
    }
  }

  return (
    <>
      <div className={cn('flex-1 overflow-y-auto px-4 py-3.5 sm:px-5', scrollClassName)}>
        {comments.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <Skeleton className="size-8 shrink-0 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-9 w-full rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-primary-50 text-primary">
              <MessageCircle className="size-5" />
            </span>
            <p className="mt-2.5 text-sm font-bold text-navy">No comments yet</p>
            <p className="mt-0.5 text-xs text-muted">Start the conversation — share a note or question below.</p>
          </div>
        ) : (
          <ul className="space-y-3.5">
            {list.map((c) => {
              const isHr = c.authorTitle.toLowerCase() === 'hr'
              return (
                <li key={c.id} className="group flex items-start gap-2.5">
                  <Avatar name={c.authorName} src={c.avatarUrl} className="mt-0.5 size-8 shrink-0 text-[10px] ring-1" />
                  <div className="min-w-0 flex-1">
                    <div className="rounded-2xl rounded-tl-sm bg-bg px-3.5 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-xs font-extrabold text-navy">{c.authorName}</span>
                          {isHr ? (
                            <span className="shrink-0 rounded-full bg-primary-50 px-1.5 py-0.25 text-[9.5px] font-bold text-primary">
                              HR
                            </span>
                          ) : c.authorTitle ? (
                            <span className="hidden truncate text-[10.5px] text-muted sm:inline">· {c.authorTitle}</span>
                          ) : null}
                        </div>
                        {c.isMine && (
                          <button
                            type="button"
                            disabled={remove.isPending}
                            onClick={() => remove.mutate(c.id)}
                            aria-label="Delete comment"
                            title="Delete comment"
                            className="shrink-0 rounded-md p-1 text-muted transition hover:bg-danger-50 hover:text-danger"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[13.5px] leading-relaxed whitespace-pre-line text-ink [overflow-wrap:anywhere]">
                        {c.body}
                      </p>
                    </div>
                    <p className="mt-1 px-1 text-[10.5px] font-medium text-muted">{timeAgo(c.createdAt)}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <div ref={endRef} />
      </div>

      {/* Bottom Sticky Comment Composer */}
      <div className="shrink-0 border-t border-line bg-surface px-3.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
        {add.isError && (
          <p className="mb-2 rounded-lg bg-danger-50 px-2.5 py-1.5 text-xs font-medium text-danger">
            {(add.error as Error)?.message ?? 'Could not post comment.'}
          </p>
        )}
        <form onSubmit={submit} className="flex items-center gap-2">
          <Avatar
            name={employee?.fullName ?? 'You'}
            src={employee?.avatarUrl}
            className="size-8 shrink-0 text-[10px] ring-1"
          />
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-2xl border border-line bg-bg/70 p-1 focus-within:border-primary focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/15">
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              placeholder="Add a comment…"
              aria-label="Add a comment"
              className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-[13.5px] text-navy placeholder:text-muted/80 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Post comment"
              disabled={add.isPending || !text.trim()}
              className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-2xs transition hover:bg-primary-600 active:scale-95 disabled:opacity-35"
            >
              <Send className="size-3.5" />
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

/** TikTok / Instagram Reels style slide-up bottom sheet for commenting on a Reel. */
export function AnnouncementCommentsSheet({
  announcementId,
  title,
  initialCount = 0,
  open,
  onOpenChange,
}: {
  announcementId: string | null
  title?: string
  initialCount?: number
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const comments = useAnnouncementComments(announcementId ?? '', open && Boolean(announcementId))
  const count = comments.data ? comments.data.length : initialCount

  return (
    <RD.Root open={open && Boolean(announcementId)} onOpenChange={onOpenChange}>
      <RD.Portal>
        <RD.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
        <RD.Content className="fixed inset-x-0 bottom-0 z-50 flex h-[72dvh] max-h-[640px] flex-col overflow-hidden rounded-t-[28px] bg-surface shadow-float focus:outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[600px] sm:w-[calc(100%-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl">
          {/* Mobile Drag Handle */}
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span aria-hidden className="h-1 w-10 rounded-full bg-line" />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
            <div className="min-w-0">
              <RD.Title className="flex items-center gap-2 text-[15px] font-extrabold text-navy">
                <span>Comments</span>
                <span className="rounded-full bg-primary-50 px-2 py-0.25 text-[11px] font-bold text-primary tabular-nums">
                  {count}
                </span>
              </RD.Title>
              {title && <RD.Description className="truncate text-[11.5px] text-muted">{title}</RD.Description>}
            </div>
            <RD.Close
              aria-label="Close comments"
              className="rounded-xl p-1.5 text-muted transition hover:bg-bg hover:text-navy"
            >
              <X className="size-5" />
            </RD.Close>
          </div>

          {announcementId && <CommentsBody announcementId={announcementId} enabled={open} />}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  )
}

/** Inline Comments section for Announcement Detail pages & desktop views. */
export function AnnouncementCommentsCard({
  announcementId,
  initialCount = 0,
  className,
}: {
  announcementId: string
  initialCount?: number
  className?: string
}) {
  const comments = useAnnouncementComments(announcementId, Boolean(announcementId))
  const count = comments.data ? comments.data.length : initialCount

  return (
    <section className={cn('card flex flex-col overflow-hidden rounded-[24px] lg:rounded-2xl', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <MessageCircle className="size-4" />
          </span>
          <div>
            <h2 className="flex items-center gap-2 text-[14px] font-extrabold text-navy">
              Comments
              <span className="rounded-full bg-primary-50 px-2 py-0.25 text-[10.5px] font-bold text-primary tabular-nums">
                {count}
              </span>
            </h2>
            <p className="text-[11px] text-muted">Visible to teammates who can view this announcement</p>
          </div>
        </div>
      </div>

      <CommentsBody announcementId={announcementId} scrollClassName="max-h-96" />
    </section>
  )
}
