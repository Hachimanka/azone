import { useSyncExternalStore } from 'react'

const DESKTOP_QUERY = '(min-width: 1024px)'

function subscribe(callback: () => void) {
  const mql = window.matchMedia(DESKTOP_QUERY)
  mql.addEventListener('change', callback)
  return () => mql.removeEventListener('change', callback)
}

function getSnapshot() {
  return window.matchMedia(DESKTOP_QUERY).matches
}

/**
 * Matches Tailwind's `lg` breakpoint (1024px+).
 * Lets laptop/PC views use the full APAY executive design without touching mobile (< 1024px).
 */
export function useIsDesktop() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
