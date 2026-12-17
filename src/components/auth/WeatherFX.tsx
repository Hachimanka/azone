import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { LoginScene } from './loginScene'

/**
 * Screen-space weather for the login page.
 * - Back layer (behind the ocean): stars + moon at night, sun glow at golden hour
 * - Front layer (over the card, under the front ship pass): rain, snow, wind streaks & leaves
 * - Storms add lightning bolts with a sky flash
 */
export function WeatherFX({ scene }: { scene: LoginScene }) {
  const reduce = useReducedMotion()
  const frontRef = useRef<HTMLCanvasElement>(null)
  const backRef = useRef<HTMLCanvasElement>(null)
  const [flash, setFlash] = useState(0)
  const { weather, time } = scene

  useEffect(() => {
    const front = frontRef.current
    const back = backRef.current
    if (!front || !back) return
    const fctx = front.getContext('2d')!
    const bctx = back.getContext('2d')!

    let W = 0
    let H = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      W = window.innerWidth
      H = window.innerHeight
      for (const c of [front, back]) {
        c.width = W * dpr
        c.height = H * dpr
        c.style.width = `${W}px`
        c.style.height = `${H}px`
      }
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seed()
    }

    const rand = (a: number, b: number) => a + Math.random() * (b - a)
    const area = () => (W * H) / 1e4

    type Drop = { x: number; y: number; len: number; v: number; a: number }
    type Flake = { x: number; y: number; r: number; v: number; sway: number; ph: number; a: number }
    type Streak = { x: number; y: number; len: number; v: number; a: number; curve: number }
    type Leaf = { x: number; y: number; v: number; rot: number; spin: number; ph: number; hue: number; s: number }
    type Star = { x: number; y: number; r: number; ph: number; tw: number }

    let drops: Drop[] = []
    let flakes: Flake[] = []
    let streaks: Streak[] = []
    let leaves: Leaf[] = []
    let stars: Star[] = []

    const isRain = weather === 'rain' || weather === 'storm'
    const rainAngle = weather === 'storm' ? 0.36 : 0.18 // radians from vertical
    const night = time === 'night'

    function seed() {
      drops = []
      flakes = []
      streaks = []
      leaves = []
      stars = []
      if (isRain) {
        const n = Math.round(area() * (weather === 'storm' ? 1.9 : 1.1))
        for (let i = 0; i < n; i++) drops.push({ x: rand(-0.2 * W, W * 1.1), y: rand(-H, H), len: rand(14, 28), v: rand(850, 1300), a: rand(0.14, 0.34) })
      }
      if (weather === 'christmas') {
        const n = Math.round(area() * 1.3)
        for (let i = 0; i < n; i++) {
          const r = Math.pow(Math.random(), 2.2) * 3 + 0.8
          flakes.push({ x: rand(0, W), y: rand(-H, H), r, v: 18 + r * 16, sway: rand(10, 30), ph: rand(0, 6.28), a: rand(0.55, 0.95) })
        }
      }
      if (weather === 'windy') {
        const n = Math.max(6, Math.round(area() * 0.1))
        for (let i = 0; i < n; i++) streaks.push(newStreak(true))
        const m = Math.max(4, Math.round(area() * 0.06))
        for (let i = 0; i < m; i++) leaves.push(newLeaf(true))
      }
      if (night && !isRain) {
        const n = Math.round(area() * 1.4)
        for (let i = 0; i < n; i++) {
          stars.push({ x: rand(0, W), y: Math.pow(Math.random(), 1.6) * H * 0.6, r: Math.random() < 0.08 ? rand(1.1, 1.7) : rand(0.4, 1), ph: rand(0, 6.28), tw: rand(0.6, 2.2) })
        }
      }
    }
    function newStreak(anywhere = false): Streak {
      return { x: anywhere ? rand(-W * 0.3, W) : rand(-W * 0.6, -60), y: rand(H * 0.08, H * 0.95), len: rand(80, 220), v: rand(700, 1200), a: rand(0.1, 0.28), curve: rand(-14, 14) }
    }
    function newLeaf(anywhere = false): Leaf {
      return { x: anywhere ? rand(0, W) : rand(-80, -20), y: rand(H * 0.05, H * 0.8), v: rand(160, 320), rot: rand(0, 6.28), spin: rand(-5, 5), ph: rand(0, 6.28), hue: rand(70, 120), s: rand(5, 9) }
    }

    // Lightning
    let bolt: { pts: [number, number][]; until: number } | null = null
    let nextStrike = performance.now() + rand(2500, 6000)
    const strike = (now: number) => {
      const pts: [number, number][] = []
      let x = rand(W * 0.1, W * 0.9)
      let y = 0
      const endY = H * rand(0.5, 0.66)
      while (y < endY) {
        pts.push([x, y])
        y += rand(18, 42)
        x += rand(-26, 26)
      }
      pts.push([x, endY])
      bolt = { pts, until: now + 220 }
      setFlash((f) => f + 1)
      nextStrike = now + rand(5000, 12000)
    }

    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now / 1000
      fctx.clearRect(0, 0, W, H)
      bctx.clearRect(0, 0, W, H)

      // --- back layer: stars ---
      for (const s of stars) {
        const tw = reduce ? 0.8 : 0.55 + 0.45 * Math.sin(t * s.tw + s.ph)
        bctx.fillStyle = `rgba(235,242,255,${0.85 * tw})`
        bctx.beginPath()
        bctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        bctx.fill()
      }

      // --- front layer ---
      if (drops.length) {
        const dx = Math.sin(rainAngle)
        const dy = Math.cos(rainAngle)
        fctx.lineCap = 'round'
        fctx.lineWidth = 1.1
        for (const d of drops) {
          if (!reduce) {
            d.x += dx * d.v * dt
            d.y += dy * d.v * dt
            if (d.y > H || d.x > W + 40) {
              d.y = rand(-80, -10)
              d.x = rand(-0.3 * W, W)
            }
          }
          fctx.strokeStyle = `rgba(214,226,240,${d.a})`
          fctx.beginPath()
          fctx.moveTo(d.x, d.y)
          fctx.lineTo(d.x - dx * d.len, d.y - dy * d.len)
          fctx.stroke()
        }
      }

      for (const f of flakes) {
        if (!reduce) {
          f.y += f.v * dt
          f.x += Math.sin(t * 0.8 + f.ph) * f.sway * dt + 6 * dt
          if (f.y > H + 6) {
            f.y = -6
            f.x = rand(0, W)
          }
          if (f.x > W + 6) f.x = -6
        }
        fctx.fillStyle = `rgba(255,255,255,${f.a})`
        fctx.beginPath()
        fctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        fctx.fill()
      }

      if (streaks.length) {
        fctx.lineCap = 'round'
        for (const s of streaks) {
          if (!reduce) {
            s.x += s.v * dt
            if (s.x - s.len > W) Object.assign(s, newStreak())
          }
          const g = fctx.createLinearGradient(s.x - s.len, s.y, s.x, s.y)
          g.addColorStop(0, 'rgba(255,255,255,0)')
          g.addColorStop(0.7, `rgba(255,255,255,${s.a})`)
          g.addColorStop(1, 'rgba(255,255,255,0)')
          fctx.strokeStyle = g
          fctx.lineWidth = 1.4
          fctx.beginPath()
          fctx.moveTo(s.x - s.len, s.y)
          fctx.quadraticCurveTo(s.x - s.len / 2, s.y + s.curve, s.x, s.y)
          fctx.stroke()
        }
        for (const l of leaves) {
          if (!reduce) {
            l.x += l.v * dt
            l.y += Math.sin(t * 2 + l.ph) * 40 * dt + 12 * dt
            l.rot += l.spin * dt
            if (l.x > W + 40 || l.y > H + 20) Object.assign(l, newLeaf())
          }
          fctx.save()
          fctx.translate(l.x, l.y)
          fctx.rotate(l.rot)
          fctx.fillStyle = `hsla(${l.hue}, 55%, ${night ? 25 : 42}%, 0.9)`
          fctx.beginPath()
          fctx.ellipse(0, 0, l.s, l.s * 0.45, 0, 0, Math.PI * 2)
          fctx.fill()
          fctx.restore()
        }
      }

      if (weather === 'storm' && !reduce) {
        if (now > nextStrike) strike(now)
        if (bolt && now < bolt.until) {
          fctx.save()
          fctx.strokeStyle = 'rgba(235,240,255,0.95)'
          fctx.shadowColor = 'rgba(180,200,255,1)'
          fctx.shadowBlur = 18
          fctx.lineWidth = 2.2
          fctx.beginPath()
          bolt.pts.forEach(([x, y], i) => (i ? fctx.lineTo(x, y) : fctx.moveTo(x, y)))
          fctx.stroke()
          fctx.restore()
        }
      }

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [weather, time, reduce])

  const showMoon = time === 'night' && weather !== 'rain' && weather !== 'storm'
  const showSunGlow = time === 'sunset' && weather !== 'rain' && weather !== 'storm'

  return (
    <>
      {/* Back layer: behind the ocean */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[2]">
        {showMoon && (
          <div
            className="absolute top-[9%] left-[14%] size-16 rounded-full sm:size-20"
            style={{
              background: 'radial-gradient(circle at 38% 36%, #fffdf2 0%, #f1ecd8 55%, #d9d3bd 100%)',
              boxShadow: '0 0 40px 12px rgba(255,248,220,0.28), 0 0 120px 50px rgba(190,210,255,0.14)',
            }}
          />
        )}
        {showSunGlow && (
          <div
            className="absolute bottom-[30%] left-1/2 h-[46vh] w-[90vw] -translate-x-1/2 translate-y-1/2 rounded-full"
            style={{ background: 'radial-gradient(ellipse at center, rgba(255,196,120,0.55) 0%, rgba(255,140,80,0.22) 35%, transparent 70%)' }}
          />
        )}
        <canvas ref={backRef} className="absolute inset-0" />
      </div>

      {/* Front layer: precipitation / wind over the scene */}
      <canvas ref={frontRef} aria-hidden className="pointer-events-none fixed inset-0 z-[25]" />

      {/* Lightning sky flash */}
      {weather === 'storm' && flash > 0 && (
        <div
          key={flash}
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[24] bg-[#dfe7ff]"
          style={{ animation: 'azone-lightning 700ms ease-out forwards' }}
        />
      )}
    </>
  )
}
