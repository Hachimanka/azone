import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { LogOut } from 'lucide-react'
import { create } from 'zustand'
import { AzoneLoader } from '@/components/shared/AzoneLoader'
import { MonolithBackdrop } from '@/components/shared/MonolithBackdrop'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useAuth } from '@/store/auth'

type RevealPhase = 'idle' | 'loading' | 'opening'

type WorkspaceRevealState = {
  phase: RevealPhase
  message: string
}

export const useWorkspaceReveal = create<WorkspaceRevealState>(() => ({
  phase: 'idle',
  message: 'Signing you in…',
}))

let revealTimers: number[] = []

function clearRevealTimers() {
  revealTimers.forEach(clearTimeout)
  revealTimers = []
}

/**
 * Exact same 3D Spatial Dive sign-in transition as APAY:
 * 1. Covers viewport with the continuous AZONE Monolith loading screen while preloading Dashboard.
 * 2. Commits session & navigates to /app underneath while covered.
 * 3. Zooms the loader and AZone logo forward past the camera with soft depth blur as the
 *    live Dashboard glides forward into focus.
 */
export function startWorkspaceReveal(commitNavigation: () => void) {
  clearRevealTimers()
  void import('@/pages/DashboardPage')
  useWorkspaceReveal.setState({ phase: 'loading', message: 'Signing you in…' })

  const t1 = window.setTimeout(() => {
    useWorkspaceReveal.setState({ message: 'Opening your workspace…' })
  }, 850)

  const t2 = window.setTimeout(() => {
    commitNavigation()
  }, 1550)

  const t3 = window.setTimeout(() => {
    useWorkspaceReveal.setState({ phase: 'opening' })
  }, 1820)

  const t4 = window.setTimeout(() => {
    useWorkspaceReveal.setState({ phase: 'idle' })
  }, 2720)

  revealTimers = [t1, t2, t3, t4]
}

const DIVE_EASE = [0.16, 1, 0.3, 1] as const

export function WorkspaceReveal() {
  const phase = useWorkspaceReveal((s) => s.phase)
  const message = useWorkspaceReveal((s) => s.message)
  const reduce = useReducedMotion()

  if (phase === 'idle' || typeof document === 'undefined') return null

  const opening = phase === 'opening'

  const overlay = (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={message}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={opening ? 'pointer-events-none fixed inset-0 z-[110] overflow-hidden select-none' : 'fixed inset-0 z-[110] overflow-hidden select-none'}
    >
      {/* 3D Spatial Dive plane */}
      <motion.div
        initial={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
        animate={
          opening
            ? reduce
              ? { opacity: 0 }
              : { scale: 1.42, opacity: 0, filter: 'blur(18px)' }
            : { scale: 1, opacity: 1, filter: 'blur(0px)' }
        }
        transition={reduce ? { duration: 0.18 } : { duration: 0.85, ease: DIVE_EASE }}
        className="relative flex h-full w-full items-center justify-center overflow-hidden bg-bg will-change-transform"
      >
        <MonolithBackdrop className="pointer-events-none absolute inset-0 overflow-hidden select-none" />

        <motion.div
          initial={{ scale: 1, opacity: 1 }}
          animate={opening ? (reduce ? { opacity: 0 } : { scale: 1.55, opacity: 0 }) : { scale: 1, opacity: 1 }}
          transition={reduce ? { duration: 0.15 } : { duration: 0.68, ease: DIVE_EASE }}
          className="relative z-10 flex items-center justify-center will-change-transform"
        >
          <AzoneLoader size="lg" message={message} className="!static !bg-transparent" hideBackdrop />
        </motion.div>
      </motion.div>
    </motion.div>
  )

  return createPortal(overlay, document.body)
}

/* ==================== SIGN-OUT CONFIRMATION MODAL + 5s LOADER ==================== */

const SIGNOUT_LOADING_MS = 5000

type SignOutState = {
  confirmOpen: boolean
  signingOut: boolean
}

const useSignOutStore = create<SignOutState>(() => ({
  confirmOpen: false,
  signingOut: false,
}))

/** Trigger the AZONE Sign out confirmation modal from any screen (Topbar, Profile, ChangePassword). */
export function requestSignOut() {
  if (useSignOutStore.getState().signingOut) return
  useSignOutStore.setState({ confirmOpen: true })
}

export function SignOutModal() {
  const { confirmOpen, signingOut } = useSignOutStore()
  const employee = useAuth((s) => s.session?.employee)
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleConfirm = () => {
    if (signingOut) return
    useSignOutStore.setState({ confirmOpen: false, signingOut: true })
    timerRef.current = window.setTimeout(() => {
      queryClient.clear()
      logout()
      useSignOutStore.setState({ signingOut: false })
      navigate('/login', { replace: true })
    }, SIGNOUT_LOADING_MS)
  }

  return (
    <>
      <AnimatePresence>{signingOut && <AzoneLoader key="azone-signout-loader" fullscreen message="Signing you out…" />}</AnimatePresence>

      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => useSignOutStore.setState({ confirmOpen: open })}
        title="Sign out of AZONE?"
        description="You’ll need to sign in again with your Aznar account to access your workspace."
      >
        {employee && (
          <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-bg/70 p-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger-50 text-danger">
              <LogOut className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy">{employee.fullName}</p>
              <p className="truncate text-xs text-muted">{employee.email}</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="rounded-full sm:min-w-28"
            onClick={() => useSignOutStore.setState({ confirmOpen: false })}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            className="rounded-full bg-danger text-white shadow-[0_10px_24px_-10px_rgb(200_50_50/0.6)] hover:bg-danger/90 sm:min-w-32"
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </Button>
        </div>
      </Dialog>
    </>
  )
}
