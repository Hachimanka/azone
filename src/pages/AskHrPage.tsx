import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Bot,
  CalendarDays,
  Check,
  Copy,
  Landmark,
  Palmtree,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { useAsk, useInquiryStatus } from '@/services/queries'
import { useAuth } from '@/store/auth'
import type { InquiryTurn } from '@/services/types'
import { cn } from '@/lib/cn'
import { useIsDesktop } from '@/lib/useIsDesktop'

const STARTER_CARDS = [
  {
    title: 'Leave credits',
    question: 'How many leave credits do I have left?',
    icon: Palmtree,
    tile: 'bg-success-50 text-success',
  },
  {
    title: 'Latest payslip',
    question: 'Explain my latest payslip',
    icon: Wallet,
    tile: 'bg-primary-50 text-primary',
  },
  {
    title: 'Loan balance',
    question: 'What is my loan balance?',
    icon: Landmark,
    tile: 'bg-violet-50 text-violet',
  },
  {
    title: 'Next holiday',
    question: 'When is the next holiday?',
    icon: CalendarDays,
    tile: 'bg-warning-50 text-warning',
  },
]

const STARTERS = STARTER_CARDS.map((c) => c.question)

const dotMeshStyle = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

/** AI inquiry (checklist #81): questions answered from the employee's own records only. */
export function AskHrPage() {
  const isDesktop = useIsDesktop()
  const [params] = useSearchParams()
  const employee = useAuth((s) => s.session?.employee)
  const status = useInquiryStatus()
  const ask = useAsk()

  const [turns, setTurns] = useState<InquiryTurn[]>([])
  const [suggestions, setSuggestions] = useState<string[]>(STARTERS)
  const [text, setText] = useState(() => params.get('q') ?? '')
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null)

  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [turns, ask.isPending])

  // Focus composer when arriving from an announcement reel with a pre-filled question
  useEffect(() => {
    if (params.get('q')) inputRef.current?.focus()
  }, [params])

  async function send(question: string) {
    const q = question.trim()
    if (q.length < 2 || ask.isPending) return
    setText('')
    const history = turns.slice(-12)
    setTurns((t) => [...t, { role: 'user', content: q }])
    try {
      const res = await ask.mutateAsync({ question: q, history })
      setTurns((t) => [...t, { role: 'assistant', content: res.answer }])
      if (res.suggestions.length) setSuggestions(res.suggestions)
    } catch (e) {
      setTurns((t) => [...t, { role: 'assistant', content: `Sorry, I couldn’t answer that: ${(e as Error).message}` }])
    }
  }

  const resetChat = () => {
    setTurns([])
    setSuggestions(STARTERS)
    setText('')
  }

  const copyReply = async (idx: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedIdx(idx)
      window.setTimeout(() => setCopiedIdx((c) => (c === idx ? null : c)), 1600)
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
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">HR Self-Service</p>
            <div className="mt-0.5 flex items-center gap-2.5">
              <h1 className="text-[26px] font-extrabold tracking-tight text-navy">Ask HR</h1>
              {status.data && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                    status.data.ai ? 'bg-violet-50 text-violet' : 'bg-primary-50 text-primary',
                  )}
                >
                  <Sparkles className="size-3" />
                  {status.data.ai ? 'AI Assistant' : 'HR Helper'}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[13px] text-muted">
              Ask private questions about your own leave credits, payslips, loans, attendance, or company holidays.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {turns.length > 0 && (
              <button
                type="button"
                onClick={resetChat}
                className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary"
              >
                <RotateCcw className="size-3.5" /> New chat
              </button>
            )}
            <Link
              to="/app/requests"
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary"
            >
              Open Requests
            </Link>
          </div>
        </div>

        {/* 2-Column APAY Workspace: Quick Prompts Sidebar (left) + Chat Panel (right) */}
        <div className="grid grid-cols-12 items-start gap-5">
          {/* Left: Suggested Prompts & Privacy Card */}
          <div className="col-span-4 space-y-4">
            <div className="card overflow-hidden">
              <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <h2 className="text-[13.5px] font-extrabold text-navy">Quick questions</h2>
                  <p className="text-[11px] text-muted">Click any topic to ask right away</p>
                </div>
              </div>
              <div className="divide-y divide-line">
                {STARTER_CARDS.map(({ title, question, icon: Icon, tile }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => send(question)}
                    disabled={ask.isPending}
                    className="group flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-primary-50/35 disabled:opacity-50"
                  >
                    <span className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg', tile)}>
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-navy group-hover:text-primary">{title}</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted">{question}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="card p-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="text-xs leading-relaxed text-muted">
                  <p className="font-bold text-navy">Private to your records</p>
                  <p className="mt-0.5">
                    Answers are generated only from your own AZONE profile, payslips, DTR, loans, and leaves. For official
                    filings, use{' '}
                    <Link to="/app/requests" className="font-semibold text-primary hover:underline">
                      Requests
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Full-Height Executive Chat Panel */}
          <Card className="col-span-8 flex h-[calc(100dvh-13rem)] min-h-[500px] flex-col overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Bot className="size-4" />
                </span>
                <div>
                  <h2 className="text-[13.5px] font-extrabold text-navy">HR Assistant</h2>
                  <p className="text-[11px] text-muted">
                    {turns.length === 0 ? 'Ready to answer your HR & payroll questions' : `${turns.length} messages in thread`}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-2.5 py-0.5 text-[10.5px] font-bold text-success">
                <span className="size-1.5 rounded-full bg-success" /> Online
              </span>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-bg/40 p-5" aria-live="polite">
              {turns.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-50 text-primary">
                    <Bot className="size-6" />
                  </span>
                  <h3 className="mt-3 text-base font-extrabold text-navy">
                    Hi{employee?.firstName ? `, ${employee.firstName}` : ''}! What can I check for you?
                  </h3>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">
                    Pick a suggested prompt on the left or type any question below about your leaves, payslips, loans, or
                    company holidays.
                  </p>
                </div>
              ) : (
                <>
                  {turns.map((t, i) => {
                    const isUser = t.role === 'user'
                    return (
                      <div key={i} className={cn('flex items-end gap-2.5', isUser && 'flex-row-reverse')}>
                        {isUser ? (
                          <Avatar
                            name={employee?.fullName ?? 'You'}
                            src={employee?.avatarUrl}
                            className="size-8 shrink-0 text-[10px] ring-1"
                          />
                        ) : (
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                            <Bot className="size-4" />
                          </span>
                        )}

                        <div className={cn('group max-w-[75%] space-y-1', isUser && 'items-end')}>
                          <div
                            className={cn(
                              'rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line',
                              isUser
                                ? 'rounded-br-sm bg-primary text-white shadow-xs'
                                : 'rounded-bl-sm border border-line bg-surface text-ink shadow-2xs',
                            )}
                          >
                            {t.content}
                          </div>

                          {!isUser && (
                            <button
                              type="button"
                              onClick={() => copyReply(i, t.content)}
                              className="inline-flex items-center gap-1 px-1 text-[10.5px] font-semibold text-muted transition hover:text-primary"
                            >
                              {copiedIdx === i ? (
                                <>
                                  <Check className="size-3 text-success" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="size-3" /> Copy
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}

                  {ask.isPending && (
                    <div className="flex items-end gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                        <Bot className="size-4" />
                      </span>
                      <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-3 shadow-2xs">
                        <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-primary" />
                      </div>
                    </div>
                  )}
                </>
              )}
              <div ref={endRef} />
            </div>

            <div className="border-t border-line bg-surface p-3.5">
              {turns.length > 0 && suggestions.length > 0 && (
                <div className="no-scrollbar mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      disabled={ask.isPending}
                      className="shrink-0 rounded-full border border-line bg-bg px-3 py-1 text-[11.5px] font-semibold text-ink transition hover:border-primary/40 hover:bg-primary-50 hover:text-primary disabled:opacity-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  send(text)
                }}
                className="flex items-center gap-2 rounded-xl border border-line bg-bg/70 p-1.5 focus-within:border-primary focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/15"
              >
                <input
                  ref={inputRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={1000}
                  placeholder="Ask about leaves, payslip, loans, or holidays…"
                  aria-label="Your question"
                  className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-sm text-navy placeholder:text-muted/80 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send"
                  disabled={ask.isPending || text.trim().length < 2}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-primary-600 disabled:opacity-40"
                >
                  <Send className="size-3.5" /> Send
                </button>
              </form>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 sm:space-y-4 lg:mx-auto lg:max-w-4xl">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">Ask HR</h1>
          {status.data && (
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                status.data.ai ? 'bg-violet-50 text-violet' : 'bg-primary-50 text-primary',
              )}
            >
              <Sparkles className="size-3" />
              {status.data.ai ? 'AI' : 'Helper'}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {turns.length > 0 && (
            <button
              type="button"
              onClick={resetChat}
              className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-muted shadow-2xs transition hover:border-primary/40 hover:text-primary"
            >
              <RotateCcw className="size-3.5" /> New
            </button>
          )}
          <Link
            to="/app/requests"
            className="inline-flex h-8.5 items-center rounded-xl border border-line bg-surface px-3 text-xs font-bold text-navy shadow-2xs transition hover:border-primary/40 hover:text-primary"
          >
            Requests
          </Link>
        </div>
      </div>

      {/* Full-Height Mobile Chat Card */}
      <Card className="flex h-[calc(100dvh-13.5rem)] min-h-[440px] flex-col overflow-hidden rounded-[24px] lg:h-[calc(100dvh-10.5rem)]">
        <div className="flex-1 space-y-4 overflow-y-auto bg-bg/45 p-3.5 sm:p-5 lg:p-6" aria-live="polite">
          {turns.length === 0 ? (
            <div className="mx-auto max-w-lg space-y-4 pt-1 lg:max-w-2xl lg:pt-6">
              {/* Deep Aznar Ocean Welcome Hero */}
              <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#06223d] via-[#0b4a7d] to-[#11649d] p-5 text-white shadow-lift">
                <span aria-hidden style={dotMeshStyle} className="pointer-events-none absolute inset-0 opacity-40" />
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-12 -right-10 size-40 rounded-full bg-sky-300/20 blur-2xl"
                />
                <div className="relative flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-md">
                    <Bot className="size-5.5 text-white" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[0.1em] text-sky-200 uppercase">HR Self-Service</p>
                    <h2 className="mt-0.5 text-lg leading-snug font-extrabold text-white">
                      Hi{employee?.firstName ? `, ${employee.firstName}` : ''}! How can I help?
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-sky-100/85">
                      Ask about your leave credits, latest payslip, loans, attendance, or company holidays.
                    </p>
                  </div>
                </div>
              </div>

              {/* 2x2 Visual Starter Cards */}
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
                {STARTER_CARDS.map(({ title, question, icon: Icon, tile }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => send(question)}
                    disabled={ask.isPending}
                    className="card card-hover group flex flex-col items-start rounded-2xl p-3.5 text-left transition active:scale-[0.98] disabled:opacity-50"
                  >
                    <span className={cn('flex size-8.5 items-center justify-center rounded-xl', tile)}>
                      <Icon className="size-4" />
                    </span>
                    <p className="mt-2.5 text-xs font-extrabold text-navy group-hover:text-primary">{title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted">{question}</p>
                  </button>
                ))}
              </div>

              {/* Quiet Privacy Note */}
              <p className="flex items-center justify-center gap-1.5 px-2 text-center text-[11px] text-muted">
                <ShieldCheck className="size-3.5 shrink-0 text-primary" />
                Private to your records · Official filings go through Requests
              </p>
            </div>
          ) : (
            <>
              {turns.map((t, i) => {
                const isUser = t.role === 'user'
                return (
                  <div key={i} className={cn('flex items-end gap-2.5', isUser && 'flex-row-reverse')}>
                    {isUser ? (
                      <Avatar
                        name={employee?.fullName ?? 'You'}
                        src={employee?.avatarUrl}
                        className="size-7.5 shrink-0 text-[10px] ring-1"
                      />
                    ) : (
                      <span className="flex size-7.5 shrink-0 items-center justify-center rounded-full bg-[#06223d] text-white shadow-2xs">
                        <Bot className="size-4" />
                      </span>
                    )}

                    <div className={cn('group max-w-[82%] space-y-1 lg:max-w-[70%]', isUser && 'items-end')}>
                      <div
                        className={cn(
                          'rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-line sm:text-sm',
                          isUser
                            ? 'rounded-br-sm bg-primary text-white shadow-xs'
                            : 'rounded-bl-sm border border-line bg-surface text-ink shadow-2xs',
                        )}
                      >
                        {t.content}
                      </div>

                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => copyReply(i, t.content)}
                          className="inline-flex items-center gap-1 px-1 text-[10.5px] font-semibold text-muted transition hover:text-primary"
                        >
                          {copiedIdx === i ? (
                            <>
                              <Check className="size-3 text-success" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="size-3" /> Copy
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}

              {ask.isPending && (
                <div className="flex items-end gap-2.5">
                  <span className="flex size-7.5 shrink-0 items-center justify-center rounded-full bg-[#06223d] text-white shadow-2xs">
                    <Bot className="size-4" />
                  </span>
                  <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-3 shadow-2xs">
                    <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-primary" />
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={endRef} />
        </div>

        {/* Bottom Follow-Up Chips + Modern Pill Composer */}
        <div className="border-t border-line bg-surface p-3 sm:p-3.5">
          {turns.length > 0 && suggestions.length > 0 && (
            <div className="no-scrollbar mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  disabled={ask.isPending}
                  className="shrink-0 rounded-full border border-line bg-bg px-3 py-1 text-[11.5px] font-semibold text-ink transition hover:border-primary/40 hover:bg-primary-50 hover:text-primary disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(text)
            }}
            className="flex items-center gap-2 rounded-2xl border border-line bg-bg/70 p-1.5 focus-within:border-primary focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/15"
          >
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              placeholder="Ask about leaves, payslip, loans…"
              aria-label="Your question"
              className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-sm text-navy placeholder:text-muted/80 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={ask.isPending || text.trim().length < 2}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-xs transition hover:bg-primary-600 active:scale-95 disabled:opacity-40"
            >
              <Send className="size-4" />
            </button>
          </form>
        </div>
      </Card>
    </div>
  )
}
