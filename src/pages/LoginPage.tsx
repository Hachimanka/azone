import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Mail } from 'lucide-react'
import { LogoMark } from '@/components/brand/Logo'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { PasswordInput } from '@/components/ui/PasswordInput'
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm'
import { FloatingShip } from '@/components/auth/FloatingShip'
import { LiveOcean } from '@/components/auth/LiveOcean'
import { WeatherFX } from '@/components/auth/WeatherFX'
import { oceanLook, skyGrade, useLoginScene } from '@/components/auth/loginScene'
import { startWorkspaceReveal, useWorkspaceReveal } from '@/components/shared/WorkspaceReveal'
import { api, isMockApi } from '@/services/api'
import { useAuth } from '@/store/auth'

const schema = z.object({
  email: z.email('Enter your work email'),
  password: z.string().min(6, 'At least 6 characters'),
})

type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const session = useAuth((s) => s.session)
  const setSession = useAuth((s) => s.setSession)
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const revealPhase = useWorkspaceReveal((s) => s.phase)
  const [view, setView] = useState<'sign-in' | 'forgot'>('sign-in')
  const loginScene = useLoginScene()
  const look = useMemo(() => oceanLook(loginScene.weather, loginScene.time), [loginScene.weather, loginScene.time])
  const grade = useMemo(() => skyGrade(loginScene.weather, loginScene.time), [loginScene.weather, loginScene.time])

  const login = useMutation({
    mutationFn: (v: FormValues) => api.login(v.email, v.password),
    onSuccess: (s) => {
      startWorkspaceReveal(() => {
        setSession(s)
        navigate('/app', { replace: true })
      })
    },
  })

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  if (session) return <Navigate to="/app" replace />

  const isSigningIn = revealPhase !== 'idle'

  return (
    <div className="relative flex h-dvh w-full items-center justify-center overflow-hidden bg-[#6ec3ff] px-4 py-4 select-none sm:px-6">
      {/* 1. Full-bleed Pixar-style 3D Sunny Maritime Ocean & Lighthouse Panorama */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src="/azone-ocean-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-bottom transition-[filter] duration-[1500ms] will-change-transform"
          style={{
            filter: grade.filter,
            ...(reduce ? {} : { animation: 'azone-ocean-breathe 20s ease-in-out infinite' }),
          }}
        />
        {/* Live weather / time-of-day sky grade */}
        {grade.overlays.map((bg, i) => (
          <div key={`${loginScene.weather}-${loginScene.time}-${i}`} className="absolute inset-0 animate-[dialog-fade_1.2s_ease-out]" style={{ background: bg }} />
        ))}
        {/* Soft sunlit sky atmospheric tint so the centered porcelain card pops cleanly */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_58%_58%_at_50%_46%,rgba(255,255,255,0.16),transparent_72%)]" />
      </div>

      {/* 1b. Live Real-Time Rolling & Sparkling GLSL Ocean Surface (strictly behind the card!) */}
      <WeatherFX scene={loginScene} />
      <LiveOcean look={look} />

      {/* 2. Centered Pillowy 3D Porcelain Login Card with Nautical 3D Accents */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 18, scale: 0.96 }}
        animate={isSigningIn ? { opacity: 0, scale: 0.94, y: -10 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 mb-[4dvh] w-full max-w-[392px] sm:mb-[3dvh]"
      >
        {/* Top-left 3D fluttering blue flag */}
        <NauticalFlag />

        {/* Top-right peeking 3D white ship helm (steering wheel) */}
        <NauticalHelm />

        {/* Right-edge hanging 3D blue-and-white life buoy */}
        <NauticalBuoy />

        {/* Main 3D Pillowy Porcelain Card */}
        <div className="relative overflow-hidden rounded-[32px] border-2 border-white/95 bg-gradient-to-b from-[#ffffff] via-[#f8fbff] to-[#e9f4ff] px-6 pt-[clamp(1.35rem,3.2dvh,2rem)] pb-[clamp(1.6rem,3.8dvh,2.35rem)] shadow-[0_30px_70px_-18px_rgba(9,42,102,0.34),0_8px_20px_-6px_rgba(21,87,224,0.14),inset_0_3px_0_rgba(255,255,255,1),inset_0_-10px_20px_rgba(147,197,253,0.22)] sm:px-8">
          {/* Decorative soft blue 3D wave layers along the bottom edge of the card */}
          <svg
            aria-hidden
            viewBox="0 0 420 68"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full opacity-90"
          >
            <path d="M0 36 Q105 8 210 34 T420 28 L420 68 L0 68 Z" fill="#93c5fd" fillOpacity="0.45" />
            <path d="M0 44 Q120 20 245 46 T420 38 L420 68 L0 68 Z" fill="#38bdf8" fillOpacity="0.42" />
          </svg>

          <div className="relative z-10">
            {/* Centered AZone Logo */}
            <div className="flex items-center justify-center gap-2">
              <LogoMark animate className="size-[clamp(34px,5dvh,42px)]" />
              <span className="text-[clamp(1.35rem,2.8dvh,1.65rem)] font-extrabold tracking-tight text-brand">AZone</span>
            </div>

            {view === 'forgot' ? (
              <div className="mt-4">
                <ForgotPasswordForm initialEmail={getValues('email') ?? ''} onBack={() => setView('sign-in')} />
              </div>
            ) : (
              <>
                <div className="mt-[clamp(0.7rem,1.8dvh,1.15rem)] text-center">
                  <h1 className="text-[clamp(1.45rem,3dvh,1.85rem)] leading-tight font-extrabold tracking-tight text-navy">Welcome back</h1>
                  <p className="mt-1 text-xs font-medium text-muted sm:text-sm">Sign in with your AZone account.</p>
                  {/* Signature subtle wave flourish under subtitle */}
                  <svg aria-hidden width="46" height="8" viewBox="0 0 46 8" fill="none" className="mx-auto mt-2">
                    <path
                      d="M2 5.5C11 1.5 19 1.5 24 4.5C29 7.5 37 6.5 44 2.5"
                      stroke="url(#azone-flourish)"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="azone-flourish" x1="2" y1="4" x2="44" y2="4" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#38BDF8" />
                        <stop offset="1" stopColor="#1557E0" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                <form onSubmit={handleSubmit((v) => login.mutate(v))} className="mt-[clamp(0.85rem,2.2dvh,1.35rem)] space-y-3 select-text">
                  <Field label="Work email" error={errors.email?.message}>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
                      <Input
                        type="email"
                        autoComplete="username"
                        autoFocus
                        placeholder="you@aznar.com"
                        className="h-[clamp(2.55rem,5.4dvh,2.85rem)] rounded-2xl border-white/90 bg-white/85 pl-10 shadow-[inset_0_2px_4px_rgba(15,27,61,0.05)] focus:bg-white"
                        {...register('email')}
                      />
                    </div>
                  </Field>

                  <Field label="Password" error={errors.password?.message}>
                    <PasswordInput
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="h-[clamp(2.55rem,5.4dvh,2.85rem)] rounded-2xl border-white/90 bg-white/85 shadow-[inset_0_2px_4px_rgba(15,27,61,0.05)] focus:bg-white"
                      {...register('password')}
                    />
                  </Field>

                  <div className="-mt-0.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setView('forgot')}
                      className="text-xs font-semibold text-primary transition-colors hover:underline sm:text-[13px]"
                    >
                      Forgot password?
                    </button>
                  </div>

                  {login.isError && <p className="text-xs font-medium text-danger sm:text-sm">{login.error.message}</p>}

                  <Button
                    type="submit"
                    size="lg"
                    disabled={login.isPending || isSigningIn}
                    className="group h-[clamp(2.7rem,5.8dvh,3rem)] w-full rounded-full bg-gradient-to-b from-[#2b7cf7] via-[#1557e0] to-[#0d43b5] text-sm font-bold text-white shadow-[0_12px_24px_-8px_rgba(21,87,224,0.65),inset_0_1.5px_0_rgba(255,255,255,0.4)] hover:brightness-105 sm:text-[15px]"
                  >
                    <span>{login.isPending || isSigningIn ? 'Signing in…' : 'Sign in'}</span>
                    {!login.isPending && !isSigningIn && (
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                    )}
                  </Button>
                </form>

                {isMockApi && (
                  <p className="mt-3 rounded-xl bg-white/75 px-3 py-2 text-center text-[11px] font-medium text-primary">
                    Demo mode: any email and password works.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* 3. Freely cruising 3D ship — sets sail off-screen when signing in */}
      <FloatingShip departing={isSigningIn} scene={loginScene} />
    </div>
  )
}

/** Top-left 3D fluttering royal-blue pennant flag anchored to the card's corner */
function NauticalFlag() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 96 64"
      className="pointer-events-none absolute -top-9 left-3 z-30 h-14 w-22 drop-shadow-[0_10px_14px_rgba(12,42,102,0.28)]"
      style={{ transformOrigin: '16px 56px', animation: 'azone-flag-wave 4.2s ease-in-out infinite' }}
    >
      <defs>
        <linearGradient id="azFlagBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="55%" stopColor="#1557e0" />
          <stop offset="100%" stopColor="#0d3a9c" />
        </linearGradient>
        <linearGradient id="azGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="60%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      {/* Golden-wood pole */}
      <rect x="11" y="14" width="6.5" height="44" rx="3.2" fill="url(#azGold)" transform="rotate(-12 14 36)" />
      <circle cx="10" cy="14" r="6" fill="url(#azGold)" />
      {/* Sculpted wavy blue flag */}
      <path d="M16 14 C34 4 56 28 84 12 C76 26 74 36 80 42 C54 54 34 32 20 42 Z" fill="url(#azFlagBlue)" />
      <path d="M19 18 C35 11 54 30 76 19" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.65" />
    </svg>
  )
}

/** Top-right 3D porcelain-white ship steering wheel peeking behind the card */
function NauticalHelm() {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315]
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 120"
      className="pointer-events-none absolute -top-11 -right-6 z-0 h-28 w-28 drop-shadow-[0_12px_20px_rgba(12,42,102,0.22)] sm:-right-8 sm:h-32 sm:w-32"
      style={{ animation: 'azone-helm-turn 9s ease-in-out infinite' }}
    >
      <defs>
        <linearGradient id="azHelm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#dbeafe" />
          <stop offset="100%" stopColor="#93c5fd" />
        </linearGradient>
      </defs>
      {spokes.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 60 60)`}>
          <rect x="56.5" y="6" width="7" height="108" rx="3.5" fill="url(#azHelm)" />
          <circle cx="60" cy="8" r="5.5" fill="#ffffff" />
        </g>
      ))}
      <circle cx="60" cy="60" r="35" fill="none" stroke="url(#azHelm)" strokeWidth="11" />
      <circle cx="60" cy="60" r="14" fill="url(#azHelm)" stroke="#ffffff" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="5" fill="#93c5fd" />
    </svg>
  )
}

/** Right-edge hanging 3D blue-and-white life buoy swaying gently on a rope */
function NauticalBuoy() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 76 116"
      className="pointer-events-none absolute top-[44%] -right-7 z-30 hidden h-28 w-19 drop-shadow-[0_14px_18px_rgba(9,35,92,0.28)] sm:block"
      style={{ transformOrigin: '38px 6px', animation: 'azone-buoy-sway 5s ease-in-out infinite' }}
    >
      <defs>
        <linearGradient id="azBuoyWhite" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="azBuoyBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#0f3488" />
        </linearGradient>
      </defs>
      {/* Hanging rope */}
      <path d="M36 4 C32 22 34 32 36 42" stroke="#d6b084" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* Life buoy ring */}
      <circle cx="38" cy="66" r="24" fill="none" stroke="url(#azBuoyWhite)" strokeWidth="15" />
      {/* 4 Royal-blue stripe bands */}
      <path d="M38 42 A24 24 0 0 1 56 50" fill="none" stroke="url(#azBuoyBlue)" strokeWidth="15" />
      <path d="M56 82 A24 24 0 0 1 38 90" fill="none" stroke="url(#azBuoyBlue)" strokeWidth="15" />
      <path d="M38 90 A24 24 0 0 1 20 82" fill="none" stroke="url(#azBuoyBlue)" strokeWidth="15" />
      <path d="M20 50 A24 24 0 0 1 38 42" fill="none" stroke="url(#azBuoyBlue)" strokeWidth="15" />
      {/* Specular highlight */}
      <circle cx="38" cy="66" r="24" fill="none" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.45" />
    </svg>
  )
}
