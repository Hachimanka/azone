import { useEffect, useState } from 'react'

/**
 * Login-page "scene": live weather + time of day, used by the ocean, ship, sky grade and particles.
 *
 * - Weather comes from Open-Meteo (free, no key, CORS-enabled) for the office location.
 * - Christmas (Dec 1–31, Manila date) overrides the live weather with a snowy festive scene.
 * - Preview any combination with URL params: `?weather=rain|storm|windy|christmas|clear&time=day|sunset|night`
 */

export type Weather = 'clear' | 'rain' | 'storm' | 'windy' | 'christmas'
export type TimeOfDay = 'day' | 'sunset' | 'night'

export interface LoginScene {
  weather: Weather
  time: TimeOfDay
  tempC?: number
  windKmh?: number
  source: 'live' | 'preview' | 'fallback'
}

const LAT = Number(import.meta.env.VITE_WEATHER_LAT ?? 10.3157) // Cebu City
const LON = Number(import.meta.env.VITE_WEATHER_LON ?? 123.8854)
const TZ = 'Asia/Manila'
const CACHE_KEY = 'azone-login-weather'
const CACHE_MS = 15 * 60 * 1000

const WEATHERS: Weather[] = ['clear', 'rain', 'storm', 'windy', 'christmas']
const TIMES: TimeOfDay[] = ['day', 'sunset', 'night']

interface WeatherReading {
  fetchedAt: number
  code: number
  windKmh: number
  gustKmh: number
  tempC: number
  sunrise: string // "2026-12-17T06:12" (Manila local)
  sunset: string
}

/** Manila wall-clock parts regardless of the visitor's own timezone. */
function manilaNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0)
  return { month: get('month'), day: get('day'), minutes: get('hour') * 60 + get('minute') }
}

const toMinutes = (iso?: string) => {
  const m = iso?.match(/T(\d{2}):(\d{2})/)
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined
}

function timeOfDay(reading?: WeatherReading): TimeOfDay {
  const { minutes } = manilaNow()
  const rise = toMinutes(reading?.sunrise) ?? 6 * 60
  const set = toMinutes(reading?.sunset) ?? 17 * 60 + 40
  if ((minutes >= set - 50 && minutes <= set + 25) || (minutes >= rise - 25 && minutes <= rise + 35)) return 'sunset'
  if (minutes < rise - 25 || minutes > set + 25) return 'night'
  return 'day'
}

/** WMO weather codes -> our buckets. */
function weatherFrom(reading?: WeatherReading): Weather {
  const { month } = manilaNow()
  if (month === 12) return 'christmas'
  if (!reading) return 'clear'
  const c = reading.code
  if (c >= 95) return 'storm'
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || (c >= 71 && c <= 77) || c === 85 || c === 86) return 'rain'
  if (reading.windKmh >= 28 || reading.gustKmh >= 42) return 'windy'
  return 'clear'
}

function readCache(): WeatherReading | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return undefined
    const r = JSON.parse(raw) as WeatherReading
    return Date.now() - r.fetchedAt < CACHE_MS ? r : undefined
  } catch {
    return undefined
  }
}

async function fetchWeather(signal: AbortSignal): Promise<WeatherReading> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
    `&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m` +
    `&daily=sunrise,sunset&timezone=${encodeURIComponent(TZ)}&forecast_days=1`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`weather ${res.status}`)
  const j = await res.json()
  const reading: WeatherReading = {
    fetchedAt: Date.now(),
    code: j.current?.weather_code ?? 0,
    windKmh: j.current?.wind_speed_10m ?? 0,
    gustKmh: j.current?.wind_gusts_10m ?? 0,
    tempC: j.current?.temperature_2m,
    sunrise: j.daily?.sunrise?.[0],
    sunset: j.daily?.sunset?.[0],
  }
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(reading))
  } catch {
    /* storage full / private mode */
  }
  return reading
}

function previewFromUrl(): { weather?: Weather; time?: TimeOfDay } {
  if (typeof window === 'undefined') return {}
  const q = new URLSearchParams(window.location.search)
  const w = q.get('weather') as Weather | null
  const t = q.get('time') as TimeOfDay | null
  return {
    weather: w && WEATHERS.includes(w) ? w : undefined,
    time: t && TIMES.includes(t) ? t : undefined,
  }
}

function build(reading: WeatherReading | undefined, source: LoginScene['source']): LoginScene {
  const preview = previewFromUrl()
  return {
    weather: preview.weather ?? weatherFrom(reading),
    time: preview.time ?? timeOfDay(reading),
    tempC: reading?.tempC,
    windKmh: reading?.windKmh,
    source: preview.weather || preview.time ? 'preview' : source,
  }
}

/** Live scene for the login page; refreshes weather every 15 min and time-of-day every minute. */
export function useLoginScene(): LoginScene {
  const [reading, setReading] = useState<WeatherReading | undefined>(() => readCache())
  const [failed, setFailed] = useState(false)
  const [, setTick] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    const load = () => {
      const cached = readCache()
      if (cached) {
        setReading(cached)
        return
      }
      fetchWeather(ctrl.signal)
        .then((r) => {
          setReading(r)
          setFailed(false)
        })
        .catch((e) => {
          if (e?.name !== 'AbortError') setFailed(true)
        })
    }
    load()
    const weatherTimer = window.setInterval(load, CACHE_MS)
    const clockTimer = window.setInterval(() => setTick((n) => n + 1), 60_000)
    return () => {
      ctrl.abort()
      window.clearInterval(weatherTimer)
      window.clearInterval(clockTimer)
    }
  }, [])

  return build(reading, reading ? 'live' : failed ? 'fallback' : 'fallback')
}

/* ------------------------------------------------------------------ */
/* Visual parameters per scene                                         */
/* ------------------------------------------------------------------ */

type RGB = [number, number, number]

export interface OceanLook {
  deep: RGB
  shallow: RGB
  scatter: RGB
  skyHorizon: RGB
  skyZenith: RGB
  haze: RGB
  sunColor: RGB
  sunDir: RGB
  sunStrength: number
  amp: number
  speed: number
  chop: number
  foam: number
  rain: number
}

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const scale = (a: RGB, s: number): RGB => [a[0] * s, a[1] * s, a[2] * s]
const grey = (a: RGB): RGB => {
  const l = a[0] * 0.3 + a[1] * 0.55 + a[2] * 0.15
  return [l * 0.95, l, l * 1.08]
}

const BASE: Record<TimeOfDay, OceanLook> = {
  day: {
    deep: [0.015, 0.11, 0.3],
    shallow: [0.05, 0.27, 0.62],
    scatter: [0.14, 0.6, 0.95],
    skyHorizon: [0.62, 0.8, 0.95],
    skyZenith: [0.24, 0.5, 0.92],
    haze: [0.3, 0.56, 0.8],
    sunColor: [1, 0.97, 0.9],
    sunDir: [-0.35, 0.42, -0.84],
    sunStrength: 1,
    amp: 1,
    speed: 1,
    chop: 1,
    foam: 1,
    rain: 0,
  },
  sunset: {
    deep: [0.03, 0.05, 0.17],
    shallow: [0.1, 0.14, 0.38],
    scatter: [0.5, 0.3, 0.26],
    skyHorizon: [1.0, 0.6, 0.38],
    skyZenith: [0.38, 0.3, 0.58],
    haze: [0.78, 0.5, 0.48],
    sunColor: [1, 0.7, 0.4],
    sunDir: [0.08, 0.14, -0.99],
    sunStrength: 1.35,
    amp: 1,
    speed: 1,
    chop: 1,
    foam: 0.8,
    rain: 0,
  },
  night: {
    deep: [0.004, 0.018, 0.06],
    shallow: [0.01, 0.045, 0.13],
    scatter: [0.05, 0.14, 0.3],
    skyHorizon: [0.11, 0.17, 0.32],
    skyZenith: [0.02, 0.04, 0.12],
    haze: [0.06, 0.1, 0.2],
    sunColor: [0.78, 0.85, 1.0],
    sunDir: [0.28, 0.32, -0.9],
    sunStrength: 0.7,
    amp: 1,
    speed: 1,
    chop: 1,
    foam: 0.6,
    rain: 0,
  },
}

export function oceanLook(weather: Weather, time: TimeOfDay): OceanLook {
  const b = { ...BASE[time] }
  const desat = (amt: number, dark: number) => {
    for (const k of ['deep', 'shallow', 'scatter', 'skyHorizon', 'skyZenith', 'haze'] as const) {
      b[k] = scale(mix(b[k], grey(b[k]), amt), dark)
    }
  }
  switch (weather) {
    case 'rain':
      desat(0.55, 0.82)
      return { ...b, sunStrength: b.sunStrength * 0.12, chop: 1.25, amp: 1.1, speed: 1.1, foam: 1.1, rain: 1 }
    case 'storm':
      desat(0.7, 0.6)
      return { ...b, sunStrength: b.sunStrength * 0.05, chop: 1.6, amp: 1.45, speed: 1.3, foam: 2.0, rain: 1.6 }
    case 'windy':
      return { ...b, chop: 1.6, amp: 1.3, speed: 1.35, foam: 2.2 }
    case 'christmas':
      b.skyHorizon = mix(b.skyHorizon, [0.85, 0.92, 1.0], 0.4)
      b.scatter = mix(b.scatter, [0.45, 0.85, 1.0], 0.4)
      b.haze = mix(b.haze, [0.7, 0.82, 0.95], 0.35)
      return { ...b, sunStrength: b.sunStrength * 0.7, chop: 0.85, amp: 0.85, speed: 0.85 }
    default:
      return b
  }
}

export interface SkyGrade {
  /** CSS filter for the painted background photo */
  filter: string
  /** Stacked CSS backgrounds layered over it */
  overlays: string[]
}

export function skyGrade(weather: Weather, time: TimeOfDay): SkyGrade {
  const filters: string[] = []
  const overlays: string[] = []
  if (time === 'sunset') {
    filters.push('sepia(0.35) saturate(1.3) hue-rotate(-16deg) brightness(0.9)')
    overlays.push(
      'linear-gradient(to bottom, rgba(70,40,130,0.42) 0%, rgba(200,90,110,0.22) 40%, rgba(255,140,70,0.35) 62%, rgba(255,170,90,0.0) 80%)',
    )
  } else if (time === 'night') {
    filters.push('brightness(0.36) saturate(0.6) hue-rotate(14deg)')
    overlays.push('linear-gradient(to bottom, rgba(4,8,30,0.6) 0%, rgba(8,16,44,0.3) 60%, rgba(8,16,44,0.1) 100%)')
  }
  switch (weather) {
    case 'rain':
      filters.push('saturate(0.45) brightness(0.8) contrast(0.92)')
      overlays.push('linear-gradient(to bottom, rgba(84,94,110,0.6) 0%, rgba(110,120,132,0.38) 62%, rgba(110,120,132,0.2) 100%)')
      break
    case 'storm':
      filters.push('saturate(0.3) brightness(0.55) contrast(1.05)')
      overlays.push('linear-gradient(to bottom, rgba(22,28,40,0.72) 0%, rgba(40,48,62,0.45) 62%, rgba(40,48,62,0.25) 100%)')
      break
    case 'windy':
      filters.push('saturate(1.08) contrast(1.04)')
      break
    case 'christmas':
      filters.push(time === 'night' ? 'saturate(0.85)' : 'saturate(0.72) brightness(1.03) hue-rotate(8deg)')
      overlays.push(
        time === 'night'
          ? 'linear-gradient(to bottom, rgba(150,175,230,0.08) 0%, rgba(150,175,230,0) 70%)'
          : 'linear-gradient(to bottom, rgba(225,238,255,0.32) 0%, rgba(235,245,255,0.12) 70%, rgba(235,245,255,0) 100%)',
      )
      break
  }
  return { filter: filters.join(' ') || 'none', overlays }
}
