import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useReducedMotion } from 'motion/react'
import type { LoginScene, TimeOfDay, Weather } from './loginScene'

/** Shared wave height function so the ship and its waterline occluder ride the same swell. */
function sampleWave(x: number, z: number, t: number, amp = 1) {
  return (
    (Math.sin(x * 0.72 + t * 1.5) * 0.1 + Math.cos(z * 0.95 - t * 1.2) * 0.06 + Math.sin((x - z) * 0.52 + t * 2.1) * 0.04) *
    amp
  )
}

/** Soft round glow used for lights (nav lights, string lights, lantern). */
function makeGlowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/* ---------------- Hull lines (bow = +X, stern = -X, waterline = y 0) ---------------- */
const HULL_X0 = -1.28
const HULL_LEN = 2.66
const hullX = (u: number) => HULL_X0 + u * HULL_LEN
/** Chubby half-beam: wide modern transom, full rounded bow. */
const beamAt = (u: number) => {
  const bow = Math.pow(Math.sin(Math.min(1, (1 - u) / 0.52) * Math.PI * 0.5), 0.62)
  return 0.78 * bow * (0.84 + 0.16 * smooth(0, 0.32, u))
}
/** Sheer line rises toward the bow (the friendly "nose up" toy look). */
const deckAt = (u: number) => 0.38 + 0.16 * Math.pow(u, 2.3)
const keelAt = (u: number) =>
  -0.4 + 0.34 * Math.pow(Math.max(0, u - 0.58) / 0.42, 1.6) + 0.14 * Math.pow(Math.max(0, 0.2 - u) / 0.2, 1.5)
const uAtX = (x: number) => (x - HULL_X0) / HULL_LEN

function makeCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/** Contact shading + broken foam collar that sits on the water around the hull. */
function makeFoamTexture() {
  return makeCanvasTexture(512, 256, (ctx) => {
    const cx = 256
    const cy = 128
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(1, 0.5)
    // Darker water right against the hull (sells the "sitting in water" look)
    const shade = ctx.createRadialGradient(0, 0, 60, 0, 0, 230)
    shade.addColorStop(0, 'rgba(4,38,64,0.38)')
    shade.addColorStop(0.75, 'rgba(4,38,64,0.12)')
    shade.addColorStop(1, 'rgba(4,38,64,0)')
    ctx.fillStyle = shade
    ctx.beginPath()
    ctx.arc(0, 0, 240, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Speckled foam ring hugging the waterline
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 1400; i++) {
      const a = rnd() * Math.PI * 2
      const r = 0.8 + Math.pow(rnd(), 2.2) * 0.32
      const x = cx + Math.cos(a) * 205 * r
      const y = cy + Math.sin(a) * 92 * r
      const bowBoost = Math.cos(a) > 0.6 ? 1.6 : 1
      const s = (0.8 + rnd() * 2.6) * bowBoost
      ctx.fillStyle = `rgba(255,255,255,${(0.25 + rnd() * 0.55) * (1.15 - r * 0.5)})`
      ctx.beginPath()
      ctx.ellipse(x, y, s * 1.6, s, a, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}

/** V-shaped trailing wake behind the stern. */
function makeWakeTexture() {
  return makeCanvasTexture(512, 256, (ctx) => {
    let seed = 13
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    // Wake starts at the right edge (stern) and spreads leftward
    for (let i = 0; i < 1800; i++) {
      const tt = Math.pow(rnd(), 0.8)
      const x = 512 - tt * 512
      const spread = 18 + tt * 100
      const side = rnd() > 0.5 ? 1 : -1
      const jitter = (rnd() - 0.5) * (8 + tt * 26)
      const y = 128 + side * spread * (0.85 + rnd() * 0.3) + jitter
      const centre = rnd() < 0.25 ? 128 + (rnd() - 0.5) * spread * 0.6 : y
      const alpha = (1 - tt) * (0.25 + rnd() * 0.5)
      const s = 1 + rnd() * 2.4 * (1 - tt * 0.5)
      ctx.fillStyle = `rgba(255,255,255,${alpha})`
      ctx.beginPath()
      ctx.ellipse(x, centre, s * 2.2, s, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}

/**
 * Modern, chubby little cruising sailboat:
 * - Glossy clear-coated hull with crisp navy boot-top + brand-blue pinstripe
 * - Rounded cabin with a wraparound tinted window band
 * - Slim aluminium rig, cambered mainsail (AZone mark readable from both sides) and jib
 * - Stainless bow pulpit, lifelines and a cute coral life ring on the transom
 */
function createCuteShip() {
  const ship = new THREE.Group()
  const disposables: { dispose: () => void }[] = []

  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12 })
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d2340,
    roughness: 0.06,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    side: THREE.DoubleSide,
  })
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf0, roughness: 0.18, metalness: 0.95 })
  const mastMat = new THREE.MeshStandardMaterial({ color: 0xdde3ea, roughness: 0.3, metalness: 0.75 })
  const brandMat = new THREE.MeshPhysicalMaterial({ color: 0x1d5fe0, roughness: 0.3, clearcoat: 0.7 })
  const coralMat = new THREE.MeshPhysicalMaterial({ color: 0xff6a55, roughness: 0.35, clearcoat: 0.6 })
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.5, metalness: 0.4 })

  /* ---------- 1. Hull ---------- */
  const hullTex = makeCanvasTexture(4, 512, (ctx) => {
    // v = 0 (bottom of canvas) -> y = -0.5,  v = 1 (top) -> y = 0.65
    const yToPx = (y: number) => 512 - ((y + 0.5) / 1.15) * 512
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 4, 512)
    ctx.fillStyle = '#0f2552'
    ctx.fillRect(0, yToPx(0.075), 4, 512)
    ctx.fillStyle = '#2f7bff'
    ctx.fillRect(0, yToPx(0.115), 4, yToPx(0.085) - yToPx(0.115))
    ctx.fillStyle = '#0f2552'
    ctx.fillRect(0, yToPx(0.335), 4, yToPx(0.315) - yToPx(0.335))
  })
  hullTex.anisotropy = 1
  const hullMat = new THREE.MeshPhysicalMaterial({
    map: hullTex,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    side: THREE.DoubleSide,
  })

  const SEG_U = 48
  const SEG_S = 14 // per side
  const pos: number[] = []
  const uvs: number[] = []
  const idx: number[] = []
  const ringSize = SEG_S * 2 + 1
  for (let i = 0; i <= SEG_U; i++) {
    const u = i / SEG_U
    const x = hullX(u)
    const w = beamAt(u)
    const top = deckAt(u)
    const keel = keelAt(u)
    for (let j = 0; j < ringSize; j++) {
      const sv = (j - SEG_S) / SEG_S // -1 (port deck) .. 0 (keel) .. 1 (starboard deck)
      const a = Math.abs(sv) * Math.PI * 0.5
      const z = Math.sign(sv) * w * Math.pow(Math.sin(a), 0.5)
      const y = keel + (top - keel) * (1 - Math.pow(Math.cos(a), 0.75))
      pos.push(x, y, z)
      uvs.push(u, (y + 0.5) / 1.15)
    }
  }
  for (let i = 0; i < SEG_U; i++) {
    for (let j = 0; j < ringSize - 1; j++) {
      const a = i * ringSize + j
      const b = a + 1
      const c = a + ringSize
      const d = c + 1
      idx.push(a, c, b, b, c, d)
    }
  }
  // Transom cap (fan from its centre)
  const centreIdx = pos.length / 3
  pos.push(hullX(0), (deckAt(0) + keelAt(0)) * 0.5, 0)
  uvs.push(0, ((deckAt(0) + keelAt(0)) * 0.5 + 0.5) / 1.15)
  for (let j = 0; j < ringSize - 1; j++) idx.push(centreIdx, j + 1, j)
  idx.push(centreIdx, 0, ringSize - 1)

  const hullGeo = new THREE.BufferGeometry()
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  hullGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  hullGeo.setIndex(idx)
  hullGeo.computeVertexNormals()
  ship.add(new THREE.Mesh(hullGeo, hullMat))

  /* ---------- 2. Teak deck (crowned, follows the sheer) ---------- */
  const deckTex = makeCanvasTexture(512, 128, (ctx) => {
    ctx.fillStyle = '#d6ad7b'
    ctx.fillRect(0, 0, 512, 128)
    for (let r = 0; r < 128; r += 11) {
      ctx.fillStyle = r % 22 === 0 ? 'rgba(120,72,30,0.10)' : 'rgba(255,240,215,0.10)'
      ctx.fillRect(0, r, 512, 11)
      ctx.fillStyle = 'rgba(60,40,25,0.45)'
      ctx.fillRect(0, r, 512, 1.2)
    }
  })
  const deckGeo = new THREE.BufferGeometry()
  const dPos: number[] = []
  const dUv: number[] = []
  const dIdx: number[] = []
  const DU = 40
  const DV = 8
  for (let i = 0; i <= DU; i++) {
    const u = 0.01 + (i / DU) * 0.975
    const w = beamAt(u) * 0.93
    for (let j = 0; j <= DV; j++) {
      const s = j / DV
      const z = (s * 2 - 1) * w
      const crown = 0.025 * (1 - Math.pow(s * 2 - 1, 2))
      dPos.push(hullX(u), deckAt(u) - 0.012 + crown, z)
      dUv.push(u, s * (w / 0.78))
    }
  }
  for (let i = 0; i < DU; i++) {
    for (let j = 0; j < DV; j++) {
      const a = i * (DV + 1) + j
      dIdx.push(a, a + 1, a + DV + 1, a + 1, a + DV + 2, a + DV + 1)
    }
  }
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3))
  deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(dUv, 2))
  deckGeo.setIndex(dIdx)
  deckGeo.computeVertexNormals()
  ship.add(new THREE.Mesh(deckGeo, new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.7, side: THREE.DoubleSide })))

  // Soft rounded toe-rail along the deck edge
  const railCurve = (inset: number, lift: number, u0 = 0, u1 = 1) => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 30; i++) {
      const u = u0 + (i / 30) * (u1 - u0)
      pts.push(new THREE.Vector3(hullX(u), deckAt(u) + lift, beamAt(u) * inset))
    }
    for (let i = 30; i >= 0; i--) {
      const u = u0 + (i / 30) * (u1 - u0)
      if (i === 30 && u1 >= 0.999) continue
      pts.push(new THREE.Vector3(hullX(u), deckAt(u) + lift, -beamAt(u) * inset))
    }
    return pts
  }
  ship.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railCurve(0.995, 0.01, 0.005, 1)), 120, 0.03, 8, false),
      whiteMat,
    ),
  )

  /* ---------- 3. Round portholes ---------- */
  for (const side of [-1, 1]) {
    for (const px of [0.18, 0.5]) {
      const u = uAtX(px)
      const y = 0.22 + 0.06 * Math.pow(u, 2)
      // Find the hull's actual half-width at this height (cross-section is rounded, not boxy)
      const f = Math.min(0.999, Math.max(0, (y - keelAt(u)) / (deckAt(u) - keelAt(u))))
      const cosA = Math.pow(1 - f, 1 / 0.75)
      const z = side * (beamAt(u) * Math.pow(Math.sqrt(1 - cosA * cosA), 0.5) + 0.006)
      const g = new THREE.Group()
      g.position.set(px, y, z)
      const yaw = Math.atan2(beamAt(Math.min(1, u + 0.02)) - beamAt(Math.max(0, u - 0.02)), 0.04 * HULL_LEN)
      g.rotation.y = side > 0 ? -yaw : Math.PI + yaw
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 10, 24), chromeMat)
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.058, 24), glassMat)
      glass.position.z = 0.004
      g.add(rim, glass)
      ship.add(g)
    }
  }

  /* ---------- 4. Rounded cabin with wraparound window band ---------- */
  const cabin = new THREE.Group()
  const cabinU = uAtX(-0.28)
  cabin.position.set(-0.28, deckAt(cabinU) - 0.01, 0)
  const cabinBody = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.34, 0.82, 5, 0.13), whiteMat)
  cabinBody.position.y = 0.17
  const windowBand = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.12, 0.845, 4, 0.055), glassMat)
  windowBand.position.set(0.04, 0.2, 0)
  const roof = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.06, 0.66, 4, 0.03), whiteMat)
  roof.position.y = 0.355
  const hatch = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.04, 0.3, 3, 0.018), glassMat)
  hatch.position.set(0.15, 0.39, 0)
  const roofStripe = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.035, 0.84, 3, 0.017), brandMat)
  roofStripe.position.y = 0.315
  cabin.add(cabinBody, windowBand, roof, roofStripe, hatch)
  ship.add(cabin)

  /* ---------- 5. Coral life ring on the transom ---------- */
  const ring = new THREE.Group()
  ring.position.set(HULL_X0 - 0.015, 0.24, 0.32)
  ring.rotation.y = -Math.PI / 2
  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.034, 12, 28), whiteMat)
  ring.add(ringBase)
  for (let k = 0; k < 4; k++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.036, 12, 8, Math.PI / 4), coralMat)
    seg.rotation.z = k * (Math.PI / 2) + Math.PI / 8
    ring.add(seg)
  }
  ship.add(ring)

  /* ---------- 6. Rig: mast, boom, wires ---------- */
  const mastX = 0.3
  const mastBaseY = deckAt(uAtX(mastX)) + 0.05
  const mastTop = 2.75
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, mastTop - mastBaseY, 14), mastMat)
  mast.position.set(mastX, (mastTop + mastBaseY) / 2, 0)
  const mastCap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), brandMat)
  mastCap.position.set(mastX, mastTop + 0.02, 0)
  ship.add(mast, mastCap)

  const boomY = 0.98
  const boomEnd = -0.98
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, mastX - boomEnd, 12), mastMat)
  boom.rotation.z = Math.PI / 2
  boom.position.set((mastX + boomEnd) / 2, boomY, 0)
  const boomCapA = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), mastMat)
  boomCapA.position.set(boomEnd, boomY, 0)
  ship.add(boom, boomCapA)

  const addWire = (a: THREE.Vector3, b: THREE.Vector3, r = 0.007, mat: THREE.Material = wireMat) => {
    const dir = new THREE.Vector3().subVectors(b, a)
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 6), mat)
    m.position.copy(a).addScaledVector(dir, 0.5)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
    ship.add(m)
  }
  const bowTip = new THREE.Vector3(hullX(1) - 0.04, deckAt(1) + 0.02, 0)
  addWire(new THREE.Vector3(mastX, mastTop - 0.05, 0), bowTip)
  addWire(new THREE.Vector3(mastX, mastTop - 0.05, 0), new THREE.Vector3(HULL_X0 + 0.05, deckAt(0) + 0.03, 0))
  for (const side of [-1, 1]) {
    const u = uAtX(mastX - 0.05)
    addWire(new THREE.Vector3(mastX, 2.1, 0), new THREE.Vector3(mastX - 0.05, deckAt(u), side * beamAt(u) * 0.95))
  }
  // Mainsheet down to the cockpit
  addWire(new THREE.Vector3(boomEnd + 0.12, boomY, 0), new THREE.Vector3(boomEnd + 0.16, deckAt(uAtX(boomEnd + 0.16)), 0), 0.006)

  /* ---------- 7. Bow pulpit + lifelines (stainless) ---------- */
  const H = 0.17
  const pulpitPts: THREE.Vector3[] = []
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI / 2 + (i / 16) * Math.PI
    const u = 0.8 + Math.cos(a) * 0.17
    pulpitPts.push(new THREE.Vector3(hullX(Math.min(0.985, u)), deckAt(u) + H, Math.sin(a) * beamAt(0.8) * 0.88))
  }
  ship.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pulpitPts), 40, 0.012, 6, false), chromeMat))
  for (const side of [-1, 1]) {
    const linePts: THREE.Vector3[] = []
    for (const u of [0.06, 0.3, 0.55, 0.8]) {
      const p = new THREE.Vector3(hullX(u), deckAt(u) + H, side * beamAt(u) * 0.9)
      linePts.push(p)
      addWire(new THREE.Vector3(p.x, deckAt(u), p.z), p, 0.011, chromeMat)
    }
    addWire(linePts[0], linePts[1], 0.006, chromeMat)
    addWire(linePts[1], linePts[2], 0.006, chromeMat)
    addWire(linePts[2], linePts[3], 0.006, chromeMat)
  }

  /* ---------- 8. Sails ---------- */
  const foot = mastX - 0.05 - (boomEnd + 0.06)
  const luffBottom = boomY + 0.04
  const luffH = mastTop - 0.12 - luffBottom

  const drawSailBase = (ctx: CanvasRenderingContext2D) => {
    const g = ctx.createLinearGradient(0, 0, 512, 512)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(1, '#eef1f5')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 512)
    // Cross-cut panel seams
    ctx.strokeStyle = 'rgba(30,50,80,0.07)'
    ctx.lineWidth = 2
    for (let y = 40; y < 512; y += 52) {
      ctx.beginPath()
      ctx.moveTo(0, y + 14)
      ctx.lineTo(512, y - 14)
      ctx.stroke()
    }
    // Brand-blue foot band
    ctx.fillStyle = '#1d5fe0'
    ctx.fillRect(0, 498, 512, 14)
  }
  const sailTexFront = makeCanvasTexture(512, 512, drawSailBase)
  const sailTexBack = makeCanvasTexture(512, 512, drawSailBase)
  const markImg = new Image()
  markImg.crossOrigin = 'anonymous'
  markImg.onload = () => {
    const wPx = 150
    const hPx = wPx * (foot / luffH)
    const cx = 0.7 * 512
    const cy = (1 - 0.3) * 512
    for (const [tex, mirror] of [
      [sailTexFront, false],
      [sailTexBack, true],
    ] as const) {
      const ctx = (tex.image as HTMLCanvasElement).getContext('2d')!
      ctx.save()
      ctx.translate(cx, cy)
      if (mirror) ctx.scale(-1, 1)
      ctx.drawImage(markImg, -wPx / 2, -hPx / 2, wPx, hPx)
      ctx.restore()
      tex.needsUpdate = true
    }
  }
  markImg.src = '/azone-mark.png'

  // Mainsail: luff on the mast, foot on the boom, curved roach on the leech
  const C = 16
  const R = 22
  const mPos: number[] = []
  const mUv: number[] = []
  const mIdx: number[] = []
  const luffX = mastX - 0.05
  for (let j = 0; j <= R; j++) {
    const v = j / R
    const chord = foot * (1 - v) * (1 - 0.06 * v) + 0.17 * Math.sin(Math.PI * v) * (1 - v * 0.4) + 0.05 * v
    for (let i = 0; i <= C; i++) {
      const s = i / C
      const x = luffX - s * chord
      const y = luffBottom + v * luffH
      const z = 0.11 * Math.sin(Math.PI * Math.pow(s, 0.8)) * (1 - 0.55 * v)
      mPos.push(x, y, z)
      mUv.push(1 - (luffX - x) / foot, v)
    }
  }
  for (let j = 0; j < R; j++) {
    for (let i = 0; i < C; i++) {
      const a = j * (C + 1) + i
      const b = a + 1
      const c = a + C + 1
      const d = c + 1
      mIdx.push(a, c, b, b, c, d)
    }
  }
  const mainGeo = new THREE.BufferGeometry()
  mainGeo.setAttribute('position', new THREE.Float32BufferAttribute(mPos, 3))
  mainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mUv, 2))
  mainGeo.setIndex(mIdx)
  mainGeo.computeVertexNormals()
  const sailGroup = new THREE.Group()
  sailGroup.add(
    new THREE.Mesh(mainGeo, new THREE.MeshStandardMaterial({ map: sailTexFront, roughness: 0.65, side: THREE.FrontSide })),
    new THREE.Mesh(mainGeo, new THREE.MeshStandardMaterial({ map: sailTexBack, roughness: 0.65, side: THREE.BackSide })),
  )
  ship.add(sailGroup)

  // Jib (headsail)
  const head = new THREE.Vector3(mastX + 0.02, 2.25, 0)
  const tack = new THREE.Vector3(bowTip.x - 0.04, bowTip.y + 0.06, 0)
  const clew = new THREE.Vector3(mastX + 0.12, deckAt(uAtX(mastX)) + 0.28, 0)
  const jPos: number[] = []
  const jIdx: number[] = []
  const JC = 12
  const JR = 16
  for (let j = 0; j <= JR; j++) {
    const v = j / JR
    for (let i = 0; i <= JC; i++) {
      const s = i / JC
      const footPt = new THREE.Vector3().lerpVectors(tack, clew, s)
      const p = footPt.lerp(head, v)
      p.z = 0.09 * Math.sin(Math.PI * Math.pow(s, 0.7)) * (1 - v)
      jPos.push(p.x, p.y, p.z)
    }
  }
  for (let j = 0; j < JR; j++) {
    for (let i = 0; i < JC; i++) {
      const a = j * (JC + 1) + i
      jIdx.push(a, a + JC + 1, a + 1, a + 1, a + JC + 1, a + JC + 2)
    }
  }
  const jibGeo = new THREE.BufferGeometry()
  jibGeo.setAttribute('position', new THREE.Float32BufferAttribute(jPos, 3))
  jibGeo.setIndex(jIdx)
  jibGeo.computeVertexNormals()
  const jib = new THREE.Mesh(jibGeo, new THREE.MeshStandardMaterial({ color: 0xf3f5f8, roughness: 0.65, side: THREE.DoubleSide }))
  sailGroup.add(jib)

  /* ---------- 9. Masthead pennant ---------- */
  const flagGeo = new THREE.PlaneGeometry(0.42, 0.14, 12, 3)
  flagGeo.translate(0.21, 0, 0)
  // taper into a pennant
  const fp = flagGeo.attributes.position
  for (let i = 0; i < fp.count; i++) fp.setY(i, fp.getY(i) * (1 - (fp.getX(i) / 0.42) * 0.75))
  const flagBasePos = new Float32Array(fp.array)
  const flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshPhysicalMaterial({ color: 0x1d5fe0, roughness: 0.4, side: THREE.DoubleSide }))
  flagMesh.position.set(mastX, mastTop - 0.08, 0)
  flagMesh.rotation.y = Math.PI
  ship.add(flagMesh)

  /* ---------- 10. Night lights: nav lights, masthead & stern lights ---------- */
  const glowTex = makeGlowTexture()
  const addLight = (parent: THREE.Object3D, p: THREE.Vector3, color: number, core = 0.028, glow = 0.42) => {
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2, roughness: 0.3 })
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(core, 10, 8), mat)
    bulb.position.copy(p)
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    )
    sprite.position.copy(p)
    sprite.scale.setScalar(glow)
    parent.add(bulb, sprite)
    return { mat, sprite }
  }
  const navLights = new THREE.Group()
  const navU = 0.9
  const navY = deckAt(navU) + 0.2
  addLight(navLights, new THREE.Vector3(hullX(navU), navY, beamAt(0.8) * 0.82), 0x34ff7a) // starboard green
  addLight(navLights, new THREE.Vector3(hullX(navU), navY, -beamAt(0.8) * 0.82), 0xff3b3b) // port red
  addLight(navLights, new THREE.Vector3(mastX, mastTop + 0.1, 0), 0xffffff, 0.026, 0.5) // masthead
  addLight(navLights, new THREE.Vector3(HULL_X0 + 0.04, deckAt(0) + 0.2, 0), 0xfff1c9, 0.024, 0.36) // stern
  navLights.visible = false
  ship.add(navLights)

  /* ---------- 11. Christmas: string lights, Santa hat, mini tree, snow ---------- */
  const christmas = new THREE.Group()
  const bulbColors = [0xff3b3b, 0x3bff6a, 0xffd23b, 0x3bb0ff]
  const bulbs: { mat: THREE.MeshStandardMaterial; sprite: THREE.Sprite; phase: number }[] = []
  const stringLine = (a: THREE.Vector3, b: THREE.Vector3, n: number, sag: number) => {
    for (let k = 1; k < n; k++) {
      const f = k / n
      const p = new THREE.Vector3().lerpVectors(a, b, f)
      p.y -= Math.sin(f * Math.PI) * sag
      p.z += 0.012
      const { mat, sprite } = addLight(christmas, p, bulbColors[k % bulbColors.length], 0.024, 0.2)
      bulbs.push({ mat, sprite, phase: k * 1.7 })
    }
  }
  stringLine(new THREE.Vector3(mastX, mastTop - 0.08, 0), bowTip, 16, 0.03)
  stringLine(new THREE.Vector3(mastX, mastTop - 0.08, 0), new THREE.Vector3(HULL_X0 + 0.05, deckAt(0) + 0.03, 0), 15, 0.03)

  // Santa hat on the masthead
  const redMat = new THREE.MeshPhysicalMaterial({ color: 0xe11d2e, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xff8080) })
  const furMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 })
  const hat = new THREE.Group()
  hat.position.set(mastX, mastTop + 0.03, 0)
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 18), redMat)
  hatCone.position.y = 0.13
  hatCone.rotation.z = 0.35
  hatCone.position.x = -0.04
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.034, 10, 22), furMat)
  brim.rotation.x = Math.PI / 2
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), furMat)
  pom.position.set(-0.13, 0.24, 0)
  hat.add(hatCone, brim, pom)
  christmas.add(hat)

  // Snow on the cabin roof + boom
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 0.95 })
  const roofTopY = cabin.position.y + 0.385
  const snowCap = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.06, 0.7, 4, 0.028), snowMat)
  snowCap.position.set(cabin.position.x, roofTopY + 0.02, 0)
  const boomSnow = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, (mastX - boomEnd) * 0.8, 4, 8), snowMat)
  boomSnow.rotation.z = Math.PI / 2
  boomSnow.position.set((mastX + boomEnd) / 2 - 0.05, boomY + 0.035, 0)
  christmas.add(snowCap, boomSnow)

  // Little tree on the cabin roof, with a glowing star
  const treeMat = new THREE.MeshPhysicalMaterial({ color: 0x1f8a4c, roughness: 0.6, clearcoat: 0.3 })
  const tree = new THREE.Group()
  tree.position.set(cabin.position.x - 0.26, roofTopY + 0.05, 0)
  ;[
    [0.13, 0.16, 0.08],
    [0.1, 0.14, 0.17],
    [0.07, 0.12, 0.25],
  ].forEach(([r, h, y]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), treeMat)
    cone.position.y = y
    tree.add(cone)
  })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x8a5a2b }))
  trunk.position.y = 0.0
  tree.add(trunk)
  const star = addLight(tree, new THREE.Vector3(0, 0.34, 0), 0xffd23b, 0.03, 0.26)
  bulbs.push({ ...star, phase: 0.5 })
  ;[
    [0.07, 0.07, 0.07, 0xff3b3b],
    [-0.06, 0.14, 0.05, 0x3bb0ff],
    [0.04, 0.2, -0.05, 0xffd23b],
    [-0.05, 0.06, -0.08, 0xffd23b],
  ].forEach(([x, y, z, c]) => {
    const orn = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 6),
      new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.4 }),
    )
    orn.position.set(x, y, z)
    tree.add(orn)
  })
  christmas.add(tree)
  christmas.visible = false
  ship.add(christmas)

  /* ---------- 12. Water contact: foam collar + wake ---------- */
  const foamTex = makeFoamTexture()
  const foamMat = new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false, opacity: 1 })
  const foamGeo = new THREE.PlaneGeometry(3.5, 1.75)
  foamGeo.rotateX(-Math.PI / 2)
  const foamRing = new THREE.Mesh(foamGeo, foamMat)
  foamRing.position.set(0.05, 0.015, 0)
  foamRing.renderOrder = 2
  ship.add(foamRing)

  const wakeTex = makeWakeTexture()
  const wakeMat = new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, depthWrite: false, opacity: 0.85 })
  const wakeGeo = new THREE.PlaneGeometry(3.2, 1.6)
  wakeGeo.rotateX(-Math.PI / 2)
  const wake = new THREE.Mesh(wakeGeo, wakeMat)
  wake.position.set(HULL_X0 - 1.45, 0.012, 0)
  wake.renderOrder = 2
  ship.add(wake)

  disposables.push(hullTex, deckTex, sailTexFront, sailTexBack, foamTex, wakeTex, glowTex)

  return {
    ship,
    flagGeo,
    flagBasePos,
    sailGroup,
    foamRing,
    foamRingMat: foamMat,
    wakeMat,
    glassMat,
    navLights,
    christmas,
    bulbs,
    dispose: () => {
      disposables.forEach((d) => d.dispose())
      ship.traverse((obj) => {
        if (obj instanceof THREE.Sprite) obj.material.dispose()
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
          mats.forEach((m) => m.dispose())
        }
      })
    },
  }
}

interface ShipLook {
  sun: number
  sunI: number
  hemiSky: number
  hemiGround: number
  hemiI: number
  envI: number
  rim: number
  rimI: number
  exposure: number
  /** cabin window / porthole glow */
  windowGlow: number
  speed: number
  waveAmp: number
  waveSpeed: number
  heel: number
}

function shipLook(weather: Weather, time: TimeOfDay): ShipLook {
  const base: Record<TimeOfDay, ShipLook> = {
    day: { sun: 0xfff3dc, sunI: 2.4, hemiSky: 0xd8f0ff, hemiGround: 0x1b5a8c, hemiI: 0.7, envI: 0.55, rim: 0x7dd3fc, rimI: 0.9, exposure: 1, windowGlow: 0, speed: 1, waveAmp: 1, waveSpeed: 1, heel: 0 },
    sunset: { sun: 0xffa45e, sunI: 2.1, hemiSky: 0xffc9a0, hemiGround: 0x2a2050, hemiI: 0.55, envI: 0.35, rim: 0xff8f73, rimI: 0.8, exposure: 1, windowGlow: 0.5, speed: 1, waveAmp: 1, waveSpeed: 1, heel: 0 },
    night: { sun: 0xa8bcff, sunI: 0.6, hemiSky: 0x3a4c7a, hemiGround: 0x060a18, hemiI: 0.45, envI: 0.12, rim: 0x7d9cff, rimI: 0.55, exposure: 1.1, windowGlow: 1.2, speed: 1, waveAmp: 1, waveSpeed: 1, heel: 0 },
  }
  const l = { ...base[time] }
  switch (weather) {
    case 'rain':
      return { ...l, sunI: l.sunI * 0.35, hemiSky: time === 'day' ? 0xb8c4d0 : l.hemiSky, envI: l.envI * 0.8, rimI: l.rimI * 0.5, windowGlow: Math.max(l.windowGlow, 0.5), speed: 1.1, waveAmp: 1.2, waveSpeed: 1.1 }
    case 'storm':
      return { ...l, sunI: l.sunI * 0.2, hemiSky: time === 'day' ? 0x8e99a8 : l.hemiSky, hemiI: l.hemiI * 0.8, envI: l.envI * 0.6, rimI: l.rimI * 0.4, windowGlow: Math.max(l.windowGlow, 0.9), speed: 1.3, waveAmp: 1.9, waveSpeed: 1.3, heel: 0.12 }
    case 'windy':
      return { ...l, speed: 1.55, waveAmp: 1.5, waveSpeed: 1.35, heel: 0.2 }
    case 'christmas':
      return { ...l, sunI: l.sunI * 0.85, hemiSky: time === 'day' ? 0xe6f2ff : l.hemiSky, speed: 0.9, waveAmp: 0.85, waveSpeed: 0.85 }
    default:
      return l
  }
}

/**
 * True real-time 3D WebGL cute sailing ship smoothly cruising both in front of and behind the login card:
 * - Uses an invisible depth-only wave occluder (`colorWrite: false`) so the hull below the
 *   waterline is hidden and the live ocean canvas behind shows through.
 * - Alternates seamlessly between front foreground passes (`z-30`) and behind-the-card passes (`z-10`),
 *   turning smoothly in full 360° 3D at the outer ocean edges.
 */
export function FloatingShip({ departing = false, scene: loginScene }: { departing?: boolean; scene: LoginScene }) {
  const reduce = useReducedMotion()
  const mountRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef(loginScene)
  sceneRef.current = loginScene
  // Sign-in: the boat sets sail and leaves the screen (read inside the render loop)
  const departingRef = useRef(departing)
  departingRef.current = departing

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 80)
    // Positioned so the full ship (including its rounded royal-blue bottom hull) sits cleanly on the ocean waves
    camera.position.set(0, 3.25, 13.5)
    camera.lookAt(0, 2.55, 0)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.0
    container.appendChild(renderer.domElement)

    // Soft studio reflections for the glossy hull + sunny key light
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex
    scene.environmentIntensity = 0.55
    const hemi = new THREE.HemisphereLight(0xd8f0ff, 0x1b5a8c, 0.7)
    scene.add(hemi)
    const sun = new THREE.DirectionalLight(0xfff3dc, 2.4)
    sun.position.set(6, 10, 7)
    scene.add(sun)
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.9)
    rim.position.set(-7, 4, -5)
    scene.add(rim)

    // --- ADD THE 3D CUTE SHIP (full hull intact, zero clipping!) ---
    const built = createCuteShip()
    const ship = built.ship
    scene.add(ship)

    // Invisible, depth-only water surface: hides everything below the waterline so the hull
    // genuinely sits in the sea (the live ocean canvas behind shows through instead).
    const occGeo = new THREE.PlaneGeometry(30, 10, 90, 30)
    occGeo.rotateX(-Math.PI / 2)
    const occBase = new Float32Array(occGeo.attributes.position.array)
    const occluder = new THREE.Mesh(occGeo, new THREE.MeshBasicMaterial({ colorWrite: false }))
    occluder.renderOrder = -1
    scene.add(occluder)
    const updateOccluder = (t: number) => {
      const p = occGeo.attributes.position
      for (let i = 0; i < p.count; i++) {
        p.setY(i, sampleWave(occBase[i * 3], occBase[i * 3 + 2], t, cur.waveAmp))
      }
      p.needsUpdate = true
    }
    // Current (eased) look; snaps on first frame, then blends whenever weather/time changes
    const first = shipLook(sceneRef.current.weather, sceneRef.current.time)
    const cur = { ...first }
    const curCol = {
      sun: new THREE.Color(first.sun),
      hemiSky: new THREE.Color(first.hemiSky),
      hemiGround: new THREE.Color(first.hemiGround),
      rim: new THREE.Color(first.rim),
    }
    const tmpCol = new THREE.Color()
    const glowCol = new THREE.Color(0xffb050)
    let waveT = 0
    const applyLook = (k: number) => {
      const target = shipLook(sceneRef.current.weather, sceneRef.current.time)
      for (const key of ['sunI', 'hemiI', 'envI', 'rimI', 'exposure', 'windowGlow', 'speed', 'waveAmp', 'waveSpeed', 'heel'] as const) {
        cur[key] += (target[key] - cur[key]) * k
      }
      curCol.sun.lerp(tmpCol.setHex(target.sun), k)
      curCol.hemiSky.lerp(tmpCol.setHex(target.hemiSky), k)
      curCol.hemiGround.lerp(tmpCol.setHex(target.hemiGround), k)
      curCol.rim.lerp(tmpCol.setHex(target.rim), k)
      sun.color.copy(curCol.sun)
      sun.intensity = cur.sunI
      hemi.color.copy(curCol.hemiSky)
      hemi.groundColor.copy(curCol.hemiGround)
      hemi.intensity = cur.hemiI
      rim.color.copy(curCol.rim)
      rim.intensity = cur.rimI
      scene.environmentIntensity = cur.envI
      renderer.toneMappingExposure = cur.exposure
      built.glassMat.emissive.copy(glowCol)
      built.glassMat.emissiveIntensity = cur.windowGlow
      const { weather, time } = sceneRef.current
      built.navLights.visible = time !== 'day' || weather === 'storm' || weather === 'rain'
      built.christmas.visible = weather === 'christmas'
    }
    applyLook(1)
    updateOccluder(0)

    let worldHalfX = 5.4
    // Phones: sail fully off-screen and wait a few seconds before coming back
    let isPhone = false
    let offscreenX = 8
    let edgeX = 6 // half-width of the view at the ship's lane
    const OFFSCREEN_PAUSE_MS = 3500
    const updateSize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
      const vFov = (camera.fov * Math.PI) / 180
      const visibleH = 2 * Math.tan(vFov / 2) * camera.position.z
      const visibleW = visibleH * camera.aspect
      worldHalfX = Math.max(2.9, visibleW * (w < 640 ? 0.56 : 0.45))
      isPhone = w < 640
      // Half-width visible at the farthest lane (z = -1.1) + room for the hull, rig and wake
      const farHalfW = Math.tan(vFov / 2) * (camera.position.z + 1.1) * camera.aspect
      offscreenX = farHalfW + 2.4
      edgeX = Math.tan(vFov / 2) * camera.position.z * camera.aspect
      ship.scale.setScalar(w < 640 ? 0.62 : 0.88)
    }
    updateSize()
    window.addEventListener('resize', updateSize)

    // Smooth alternating passes: front (in front of modal, z-30) <-> behind (behind modal, z-10)
    let inFront = true
    container.style.zIndex = '30'

    let x = -worldHalfX * 0.72
    let z = 0.85
    let targetZ = 0.85
    let vx = 0.025
    let heading = 0.08
    let cruiseDir = 1 // 1 = sailing right, -1 = sailing left
    let pausedUntil = 0
    let departStarted = false
    let departHeel = 0

    let last = performance.now()
    let raf = 0

    const animate = (now: number) => {
      const rawDt = Math.min(0.036, (now - last) * 0.001)
      const dt60 = rawDt * 60
      last = now
      const t = now * 0.001
      applyLook(reduce ? 1 : Math.min(1, rawDt * 1.2))
      waveT += rawDt * cur.waveSpeed

      // Twinkling Christmas bulbs
      if (built.christmas.visible) {
        for (const b of built.bulbs) {
          const tw = reduce ? 1 : 0.55 + 0.45 * Math.sin(t * 2.4 + b.phase)
          b.mat.emissiveIntensity = 0.6 + tw * 2
          b.sprite.material.opacity = 0.35 + tw * 0.65
        }
      }

      const departing = departingRef.current && !reduce
      if (departing && !departStarted) {
        departStarted = true
        pausedUntil = 0
        inFront = true
        container.style.zIndex = '30'
        targetZ = 0.6
        cruiseDir = 1
        // If the boat is out of sight, bring it in from the left so the departure is always seen
        if (Math.abs(x) > edgeX - 0.3) {
          x = -(edgeX + 2.2)
          z = targetZ
          heading = 0.08
          vx = 0.05
        }
      }

      if (departing) {
        // Catch the wind: accelerate to the right, angle slightly toward the horizon, heel over
        vx += (0.14 - vx) * 0.045 * dt60
        x += vx * dt60
        z += (targetZ - z) * 0.04 * dt60
        let d = 0.3 - heading
        while (d > Math.PI) d -= Math.PI * 2
        while (d < -Math.PI) d += Math.PI * 2
        heading += d * Math.min(1, 0.11 * dt60)
        departHeel += (0.24 - departHeel) * 0.05 * dt60
      }

      if (!reduce && !departing) {
        // 2. Smooth cruising back and forth, alternating in front of & behind the modal cleanly at outer edges
        const desiredVx = cruiseDir * (inFront ? 0.025 : 0.022) * cur.speed
        const paused = now < pausedUntil
        const limitX = isPhone ? offscreenX : worldHalfX
        if (!paused) {
          vx += (desiredVx - vx) * 0.03 * dt60
          x = Math.max(-limitX, Math.min(limitX, x + vx * dt60))
        }
        const waveZDrift = Math.sin(t * 0.65) * 0.16
        z += (targetZ + waveZDrift - z) * 0.045 * dt60

        if (isPhone) {
          // Turn around while hidden off-screen, then re-enter after a short break
          if (!paused && Math.abs(x) >= offscreenX && Math.sign(x) === cruiseDir) {
            cruiseDir = -cruiseDir
            inFront = !inFront
            container.style.zIndex = inFront ? '30' : '10'
            targetZ = inFront ? 0.9 : -1.1
            z = targetZ
            heading = cruiseDir > 0 ? 0.08 : Math.PI - 0.08
            vx = cruiseDir * (inFront ? 0.025 : 0.022) * cur.speed
            pausedUntil = now + OFFSCREEN_PAUSE_MS
          }
        } else if (cruiseDir > 0 && x >= worldHalfX * 0.9) {
          cruiseDir = -1
          inFront = !inFront
          container.style.zIndex = inFront ? '30' : '10'
          targetZ = inFront ? 0.9 : -1.1
        } else if (cruiseDir < 0 && x <= -worldHalfX * 0.9) {
          cruiseDir = 1
          inFront = !inFront
          container.style.zIndex = inFront ? '30' : '10'
          targetZ = inFront ? 0.9 : -1.1
        }

        // 3. True 3D Y-axis rotation (smooth 360° turn, never flattens!)
        const targetHeading = cruiseDir > 0 ? 0.08 : Math.PI - 0.08
        let delta = targetHeading - heading
        while (delta > Math.PI) delta -= Math.PI * 2
        while (delta < -Math.PI) delta += Math.PI * 2
        heading += delta * Math.min(1, 0.055 * dt60)
      }

      if (!reduce) {
        // 4. Realistic wave buoyancy: ride exact wave height & slope with submerged lower keel
        const A = cur.waveAmp
        const yCenter = sampleWave(x, z, waveT, A)
        const yAhead = sampleWave(x + Math.cos(heading) * 0.55, z - Math.sin(heading) * 0.55, waveT, A)
        const yRight = sampleWave(x + Math.sin(heading) * 0.45, z + Math.cos(heading) * 0.45, waveT, A)
        const wavePitch = Math.atan2(yAhead - yCenter, 0.55) * 0.85
        const waveRoll = Math.atan2(yCenter - yRight, 0.45) * 0.95

        ship.position.set(x, yCenter, z)
        ship.rotation.order = 'YXZ'
        ship.rotation.y = heading
        ship.rotation.z = wavePitch + Math.sin(t * 1.3) * 0.02
        // Heel away from the wind (gusting a little), more in windy / stormy weather
        const heel = (cur.heel + departHeel) * (0.85 + 0.15 * Math.sin(t * 0.9)) * (cruiseDir > 0 ? 1 : -1)
        ship.rotation.x = waveRoll + Math.cos(t * 1.6) * 0.025 * A + heel
        updateOccluder(waveT)

        // 5. Fluttering 3D pennant flag, breathing sail & gentle waterline foam
        const fPos = built.flagGeo.attributes.position
        for (let i = 0; i < fPos.count; i++) {
          const fx = built.flagBasePos[i * 3]
          fPos.setZ(i, Math.sin(fx * 11 - t * 9 * cur.speed) * 0.05 * (fx / 0.42))
        }
        fPos.needsUpdate = true
        built.flagGeo.computeVertexNormals()
        built.sailGroup.scale.z = 1 + Math.sin(t * 1.8) * 0.08

        const speed = Math.min(1, Math.abs(vx) / 0.025)
        built.sailGroup.scale.z *= 1 + cur.heel + departHeel * 1.5
        const foamPulse = 1 + Math.sin(t * 2.2) * 0.03
        built.foamRing.scale.set(foamPulse, 1, foamPulse)
        built.foamRingMat.opacity = 0.85 + Math.sin(t * 2.2) * 0.1
        built.wakeMat.opacity = 0.75 * speed
      } else {
        ship.position.set(-worldHalfX * 0.68, sampleWave(-worldHalfX * 0.68, 0.35, 0, cur.waveAmp), 0.35)
        updateOccluder(0)
        ship.rotation.set(0.03, 0.25, 0.02)
      }

      renderer.render(scene, camera)
      raf = requestAnimationFrame(animate)
    }

    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', updateSize)
      built.dispose()
      occGeo.dispose()
      ;(occluder.material as THREE.Material).dispose()
      envTex.dispose()
      pmrem.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [reduce])

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D floating AZone sailing ship"
      className="pointer-events-none fixed inset-0 z-30 h-dvh w-full select-none"
    />
  )
}
