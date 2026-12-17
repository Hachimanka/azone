import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/cn'

const THRESHOLD = 64
const MAX_PULL = 96
const MAX_REFRESH_MS = 3000
const MIN_REFRESH_MS = 550
/** Ignore wheel momentum for 450ms after the page finishes scrolling up to the top. */
const WHEEL_REST_COOLDOWN_MS = 450

/** True if the event began inside a modal dialog or inside a scrolled inner container (not at its top). */
function isBlockedByInnerScroll(target: EventTarget | null): boolean {
  let el = target instanceof HTMLElement ? target : null
  while (el && el !== document.body) {
    if (el.getAttribute('role') === 'dialog') return true
    const style = window.getComputedStyle(el)
    const overflowY = style.overflowY
    if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight && el.scrollTop > 2) {
      return true
    }
    el = el.parentElement
  }
  return false
}

/**
 * Native-style Pull-to-Refresh for AZONE across all pages.
 * - Touch pull-down while at the top (phones + DevTools touch drag)
 * - Intentional upward wheel scroll AFTER resting at the top (ignores scroll momentum)
 * - Always settles within 3s so the spinner can never get stuck on slow/retrying requests
 */
export function PullToRefresh() {
  const qc = useQueryClient()
  const [pull, setPull] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const stateRef = useRef({
    tracking: false,
    engaged: false,
    startX: 0,
    startY: 0,
    pull: 0,
    refreshing: false,
    hapticFired: false,
    lastScrolledAt: 0,
    lastRefreshedAt: 0,
    wheelTimer: 0 as number | ReturnType<typeof window.setTimeout>,
  })

  useEffect(() => {
    const resetPull = () => {
      stateRef.current.pull = 0
      setPull(0)
    }

    const triggerRefresh = async () => {
      const s = stateRef.current
      if (s.refreshing) return
      // Brief cooldown so back-to-back wheel/inertia events can't immediately re-trigger
      if (Date.now() - s.lastRefreshedAt < 1500) {
        resetPull()
        return
      }
      window.clearTimeout(s.wheelTimer)
      s.tracking = false
      s.engaged = false
      s.refreshing = true
      s.pull = THRESHOLD
      setDragging(false)
      setRefreshing(true)
      setPull(THRESHOLD)

      const startedAt = Date.now()
      const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, MAX_REFRESH_MS))
      try {
        await Promise.race([qc.refetchQueries({ type: 'active' }), timeout])
      } catch {
        // Query errors are handled by each screen; never leave the spinner stuck
      } finally {
        const remaining = Math.max(0, MIN_REFRESH_MS - (Date.now() - startedAt))
        window.setTimeout(() => {
          stateRef.current.refreshing = false
          stateRef.current.lastRefreshedAt = Date.now()
          stateRef.current.pull = 0
          setRefreshing(false)
          setPull(0)
        }, remaining)
      }
    }

    const onScroll = () => {
      stateRef.current.lastScrolledAt = Date.now()
      if (window.scrollY > 2 && stateRef.current.pull > 0 && !stateRef.current.refreshing) {
        resetPull()
      }
    }

    const onTouchStart = (e: TouchEvent) => {
      const s = stateRef.current
      if (s.refreshing || e.touches.length !== 1) return
      if (window.scrollY > 2 || isBlockedByInnerScroll(e.target)) return
      const t = e.touches[0]
      s.tracking = true
      s.engaged = false
      s.hapticFired = false
      s.startX = t.clientX
      s.startY = t.clientY
      s.pull = 0
    }

    const onTouchMove = (e: TouchEvent) => {
      const s = stateRef.current
      if (!s.tracking || s.refreshing || e.touches.length !== 1) return

      const t = e.touches[0]
      const dx = t.clientX - s.startX
      const dy = t.clientY - s.startY

      if (!s.engaged) {
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 5) {
          s.tracking = false
          return
        }
        if (dy < 0) {
          s.tracking = false
          return
        }
        if (dy < 4) return
        if (window.scrollY > 2 || isBlockedByInnerScroll(e.target)) {
          s.tracking = false
          return
        }
        s.engaged = true
        setDragging(true)
      }

      if (dy <= 0) {
        resetPull()
        return
      }

      const damped = Math.min(MAX_PULL, Math.round(dy * 0.5))
      if (damped > 0 && e.cancelable) e.preventDefault()

      if (damped >= THRESHOLD && !s.hapticFired) {
        s.hapticFired = true
        navigator.vibrate?.(10)
      }

      s.pull = damped
      setPull(damped)
    }

    const onTouchEnd = () => {
      const s = stateRef.current
      if (!s.tracking) return
      const shouldRefresh = s.engaged && s.pull >= THRESHOLD && !s.refreshing
      s.tracking = false
      s.engaged = false
      setDragging(false)

      if (shouldRefresh) {
        void triggerRefresh()
      } else {
        resetPull()
      }
    }

    const onWheel = (e: WheelEvent) => {
      const s = stateRef.current
      if (s.refreshing || s.tracking) return
      // Only trigger on intentional upward wheel scroll AFTER resting at the very top
      if (e.deltaY >= 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        if (s.pull > 0) resetPull()
        return
      }
      if (window.scrollY > 2 || isBlockedByInnerScroll(e.target)) return
      if (Date.now() - s.lastScrolledAt < WHEEL_REST_COOLDOWN_MS) return
      if (Date.now() - s.lastRefreshedAt < 1500) return

      const step = Math.max(12, Math.min(26, Math.abs(e.deltaY) * 0.4))
      const next = Math.min(MAX_PULL, s.pull + step)
      s.pull = next
      setPull(next)

      window.clearTimeout(s.wheelTimer)
      if (next >= THRESHOLD) {
        void triggerRefresh()
      } else {
        s.wheelTimer = window.setTimeout(() => {
          if (!stateRef.current.refreshing && !stateRef.current.tracking) resetPull()
        }, 380)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true, capture: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true })
    window.addEventListener('wheel', onWheel, { passive: true, capture: true })
    return () => {
      window.clearTimeout(stateRef.current.wheelTimer)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('touchstart', onTouchStart, { capture: true })
      window.removeEventListener('touchmove', onTouchMove, { capture: true })
      window.removeEventListener('touchend', onTouchEnd, { capture: true })
      window.removeEventListener('touchcancel', onTouchEnd, { capture: true })
      window.removeEventListener('wheel', onWheel, { capture: true })
    }
  }, [qc])

  const visible = pull > 4 || refreshing
  const ready = pull >= THRESHOLD
  const progress = Math.min(1, pull / THRESHOLD)

  return (
    <div
      aria-live="polite"
      aria-busy={refreshing}
      className={cn(
        'pointer-events-none fixed top-[calc(env(safe-area-inset-top)+4.25rem)] left-1/2 z-[60]',
        !dragging && 'transition-all duration-300 ease-out',
      )}
      style={{
        transform: `translate3d(-50%, ${visible ? Math.min(pull * 0.52, 34) : -56}px, 0)`,
        opacity: visible ? Math.min(1, progress * 1.4) : 0,
      }}
    >
      <div
        className={cn(
          'inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold shadow-float transition-colors',
          ready || refreshing ? 'border-primary/35 text-primary' : 'text-navy',
        )}
      >
        <RefreshCw
          className={cn('size-4 shrink-0', refreshing && 'animate-spin text-primary')}
          style={!refreshing ? { transform: `rotate(${Math.round(progress * 270)}deg)` } : undefined}
        />
        <span>{refreshing ? 'Refreshing…' : ready ? 'Release to refresh' : 'Pull to refresh'}</span>
      </div>
    </div>
  )
}
