import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'

type LogoProps = { to?: string; className?: string; inverted?: boolean }

/** Circle "A" mark cropped from public/aznar-logo.png (the full company logo). */
export function LogoMark({ className, animate }: { className?: string; animate?: boolean }) {
  const reduce = useReducedMotion()
  const play = animate && !reduce
  return (
    <motion.img
      src="/azone-mark.png"
      alt=""
      aria-hidden
      draggable={false}
      initial={play ? { scale: 0.3, rotate: -120, opacity: 0 } : false}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      className={cn('size-10 shrink-0 select-none', className)}
    />
  )
}

/** Mark spins in first, then "Zone" slides out from behind it — the mark itself is the "A" in AZone. Replays whenever it mounts (e.g. expanding the sidebar). */
export function Logo({ to = '/', className, inverted }: LogoProps) {
  const reduce = useReducedMotion()

  return (
    <Link to={to} className={cn('group inline-flex items-center gap-1.5', className)} aria-label="AZone home">
      <span
        className={cn(
          'relative z-10 inline-flex transition-transform duration-300 group-hover:-rotate-6',
          inverted && 'rounded-full bg-white p-0.5 shadow-xs',
        )}
      >
        <LogoMark animate className={inverted ? 'size-8.5' : 'size-10'} />
      </span>
      {/* overflow-hidden clips the word so it appears to come out of the mark */}
      <span className="-ml-1 overflow-hidden py-1 pl-1">
        <motion.span
          initial={reduce ? false : { x: '-110%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'block text-[1.55rem] leading-none font-extrabold tracking-tight transition-colors',
            inverted ? 'text-white group-hover:text-sky-100' : 'text-brand group-hover:text-brand-700',
          )}
        >
          Zone
        </motion.span>
      </span>
    </Link>
  )
}
