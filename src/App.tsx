import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { buttonVariants } from '@/components/ui/Button'
import { useAuth } from '@/store/auth'
import { AppLayout } from '@/layouts/AppLayout'
import { AzoneLoader } from '@/components/shared/AzoneLoader'
import { SignOutModal, WorkspaceReveal } from '@/components/shared/WorkspaceReveal'
import { LoginPage } from '@/pages/LoginPage'
import { UpdateToast } from '@/components/pwa/UpdateToast'

const BOOT_SPLASH_MS = 3000

// Route-level code splitting: each app screen loads on demand
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const PayslipsPage = lazy(() => import('@/pages/PayslipsPage').then((m) => ({ default: m.PayslipsPage })))
const PayslipDetailPage = lazy(() => import('@/pages/PayslipDetailPage').then((m) => ({ default: m.PayslipDetailPage })))
const LeavesPage = lazy(() => import('@/pages/LeavesPage').then((m) => ({ default: m.LeavesPage })))
const DtrPage = lazy(() => import('@/pages/DtrPage').then((m) => ({ default: m.DtrPage })))
const RequestsPage = lazy(() => import('@/pages/RequestsPage').then((m) => ({ default: m.RequestsPage })))
const AnnouncementsPage = lazy(() => import('@/pages/AnnouncementsPage').then((m) => ({ default: m.AnnouncementsPage })))
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })))
const CompanyPage = lazy(() => import('@/pages/CompanyPage').then((m) => ({ default: m.CompanyPage })))
const LoansPage = lazy(() => import('@/pages/LoansPage').then((m) => ({ default: m.LoansPage })))
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })))
const AskHrPage = lazy(() => import('@/pages/AskHrPage').then((m) => ({ default: m.AskHrPage })))
const ChangePasswordPage = lazy(() => import('@/pages/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage })))

function RequireAuth() {
  const session = useAuth((s) => s.session)
  const location = useLocation()
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  // Signed in with an HR-issued password: nothing else opens until it is replaced
  if (session.mustChangePassword) return <Navigate to="/change-password" replace />
  return <Outlet />
}

/** Root redirects straight into the app when signed in, or to sign in otherwise. */
function Home() {
  const session = useAuth((s) => s.session)
  return <Navigate to={session ? '/app' : '/login'} replace />
}

export default function App() {
  const { pathname } = useLocation()
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    const t = window.setTimeout(() => setBooting(false), BOOT_SPLASH_MS)
    return () => clearTimeout(t)
  }, [])

  // Dark mode belongs to the signed-in app only. index.html may switch it on before a redirect away from
  // /app (e.g. to /change-password or /login); AppLayout never mounts then, so clear it here.
  // (Child effects run first, so on /app routes AppLayout has already applied the user's theme.)
  useEffect(() => {
    if (!pathname.startsWith('/app')) document.documentElement.classList.remove('dark')
  }, [pathname])

  return (
    <>
      <AnimatePresence>
        {booting && <AzoneLoader key="azone-boot-loader" fullscreen immediate message="Loading AZONE" />}
      </AnimatePresence>
      <Suspense fallback={<AzoneLoader fullscreen message="Loading AZONE" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="payslips" element={<PayslipsPage />} />
              <Route path="payslips/:id" element={<PayslipDetailPage />} />
              <Route path="leaves" element={<LeavesPage />} />
              <Route path="dtr" element={<DtrPage />} />
              <Route path="requests" element={<RequestsPage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="announcements/:id" element={<AnnouncementsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="company" element={<CompanyPage />} />
              <Route path="loans" element={<LoansPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="ask" element={<AskHrPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <WorkspaceReveal />
      <SignOutModal />
      <UpdateToast />
    </>
  )
}

function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-7xl font-extrabold text-primary-100">404</p>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-muted">The page you’re looking for doesn’t exist.</p>
      <Link to="/" className={buttonVariants()}>
        Go home
      </Link>
    </div>
  )
}
