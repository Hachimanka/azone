import { useState } from 'react'
import { MapPin, Navigation } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useGeofence, usePunch, useToday } from '@/services/queries'
import type { GeoFix, PunchKind } from '@/services/types'

const order: { key: PunchKind; label: string }[] = [
  { key: 'timeIn', label: 'Time in' },
  { key: 'breakOut', label: 'Break out' },
  { key: 'breakIn', label: 'Break in' },
  { key: 'timeOut', label: 'Time out' },
]

function currentPosition(): Promise<GeoFix | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null)
  return new Promise((resolve) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    ),
  )
}

/**
 * Geo-tagged punching (checklist #88). Only shown once HR sets up allowed sites in APAY (Settings → Geofence);
 * otherwise AZONE stays view-only and attendance comes from biometrics.
 * record = location is saved when the phone shares it; enforce = location required and must be inside a site.
 */
export function PunchCard() {
  const fence = useGeofence()
  const today = useToday()
  const punch = usePunch()
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [locating, setLocating] = useState(false)

  if (!fence.data || fence.data.mode === 'off' || fence.data.sites.length === 0) return null
  const next = order.find((p) => !today.data?.[p.key])
  const enforce = fence.data.mode === 'enforce'

  async function go() {
    if (!next) return
    setMsg(null)
    setLocating(true)
    const geo = await currentPosition()
    setLocating(false)
    if (!geo && enforce) return setMsg({ tone: 'error', text: 'Turn on location for AZONE to punch in or out.' })
    try {
      const res = await punch.mutateAsync({ kind: next.key, geo })
      const where = res.geo?.site ? (res.geo.outside ? ` — ${res.geo.distance?.toLocaleString('en-PH')} m from ${res.geo.site}` : ` at ${res.geo.site}`) : ''
      setMsg({ tone: 'ok', text: `${next.label} recorded${where}.` })
    } catch (e) {
      setMsg({ tone: 'error', text: (e as Error).message })
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader icon={MapPin} title="Punch with location" />
      <p className="mt-2 text-xs text-muted">
        {enforce ? 'Location is required and must be within an allowed site: ' : 'Your location is saved with each punch. Sites: '}
        {fence.data.sites.map((s) => s.name).join(', ')}.
      </p>
      <Button className="mt-4 w-full" onClick={go} disabled={!next || locating || punch.isPending || today.isLoading}>
        <Navigation className="size-4" />
        {!next ? 'All punches done today' : locating ? 'Getting location…' : punch.isPending ? 'Saving…' : next.label}
      </Button>
      {msg && <p className={msg.tone === 'ok' ? 'mt-3 text-sm font-medium text-success' : 'mt-3 text-sm font-medium text-danger'}>{msg.text}</p>}
    </Card>
  )
}
