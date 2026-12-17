import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Dices, ImagePlus, Palette, Smile, Sparkles, Trash2 } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { squareImageDataUrl } from '@/lib/image'
import { cn } from '@/lib/cn'
import { api } from '@/services/api'
import type { Employee } from '@/services/types'
import { useAuth } from '@/store/auth'
import {
  ACCESSORY_OPTIONS,
  AVATAR_COLORS,
  AVATAR_PRESETS,
  BROW_OPTIONS,
  EYE_OPTIONS,
  MOUTH_OPTIONS,
  avatarSvgDataUrl,
  avatarToPngDataUrl,
  randomAvatarConfig,
  type AvatarConfig,
} from './avatarEngine'

type Tab = 'presets' | 'design' | 'upload'
type PartCategory = 'color' | 'eyes' | 'brows' | 'mouth' | 'accessory'

const PART_TABS: { id: PartCategory; label: string }[] = [
  { id: 'color', label: 'Color' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'brows', label: 'Brows' },
  { id: 'mouth', label: 'Mouth' },
  { id: 'accessory', label: 'Extras' },
]

export function AvatarStudio({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const setEmployee = useAuth((s) => s.setEmployee)
  const fileInput = useRef<HTMLInputElement>(null)

  const [tab, setTab] = useState<Tab>('presets')
  const [part, setPart] = useState<PartCategory>('eyes')
  const [config, setConfig] = useState<AvatarConfig>(AVATAR_PRESETS[0].config)
  const [uploadPreview, setUploadPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const done = (e: Employee) => {
    setEmployee(e)
    onClose()
  }

  const saveAvatar = useMutation({
    mutationFn: async () => {
      if (tab === 'upload') {
        if (!uploadPreview) throw new Error('Choose a photo first')
        return api.setAvatar(uploadPreview)
      }
      const png = await avatarToPngDataUrl(config)
      return api.setAvatar(png)
    },
    onSuccess: done,
    onError: (e) => setError((e as Error).message),
  })

  const removeAvatar = useMutation({
    mutationFn: api.removeAvatar,
    onSuccess: done,
    onError: (e) => setError((e as Error).message),
  })

  const busy = saveAvatar.isPending || removeAvatar.isPending

  const onFilePick = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    try {
      setUploadPreview(await squareImageDataUrl(file))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const liveSrc = tab === 'upload' ? (uploadPreview ?? employee.avatarUrl) : avatarSvgDataUrl(config)

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Customize Avatar"
      description="Pick a ready-made avatar, design your own face, or upload a photo."
      footer={
        <div className="flex items-center gap-2.5">
          {employee.avatarUrl && (
            <Button
              type="button"
              variant="outline"
              className="text-danger hover:border-danger hover:bg-danger-50"
              onClick={() => removeAvatar.mutate()}
              disabled={busy}
            >
              <Trash2 className="size-4" />
              <span className="hidden sm:inline">{removeAvatar.isPending ? 'Removing…' : 'Remove'}</span>
            </Button>
          )}
          <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="button"
            className="flex-1"
            disabled={busy || (tab === 'upload' && !uploadPreview)}
            onClick={() => {
              setError(null)
              saveAvatar.mutate()
            }}
          >
            {saveAvatar.isPending ? 'Saving…' : 'Save avatar'}
          </Button>
        </div>
      }
    >
      {/* Top live preview + Randomize */}
      <div className="flex flex-col items-center">
        <div className="relative">
          <Avatar name={employee.fullName} src={liveSrc} className="size-28 text-3xl shadow-lift ring-4 ring-primary-100" />
          {tab !== 'upload' && (
            <button
              type="button"
              onClick={() => setConfig(randomAvatarConfig())}
              title="Randomize avatar"
              className="absolute -right-2 -bottom-1 flex size-9 items-center justify-center rounded-full border border-line bg-surface text-navy shadow-card transition hover:scale-105 hover:border-primary hover:text-primary active:scale-95"
            >
              <Dices className="size-4" />
            </button>
          )}
        </div>

        {/* Mode tabs: Avatars | Design | Upload */}
        <div className="mt-4 grid w-full grid-cols-3 rounded-2xl border border-line bg-bg p-1">
          {(
            [
              { id: 'presets', label: 'Avatars', icon: Smile },
              { id: 'design', label: 'Design', icon: Palette },
              { id: 'upload', label: 'Photo', icon: ImagePlus },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setError(null)
                setTab(id)
              }}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition',
                tab === id ? 'bg-surface text-primary shadow-card' : 'text-muted hover:text-navy',
              )}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: READY-MADE PRESETS */}
      {tab === 'presets' && (
        <div className="mt-4">
          <div className="grid grid-cols-4 gap-2.5">
            {AVATAR_PRESETS.map((p) => {
              const selected = JSON.stringify(p.config) === JSON.stringify(config)
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setConfig(p.config)}
                  className={cn(
                    'group flex flex-col items-center gap-1.5 rounded-2xl border p-2 transition',
                    selected ? 'border-primary bg-primary-50/70 ring-2 ring-primary/25' : 'border-line bg-bg/40 hover:border-primary-200 hover:bg-surface',
                  )}
                >
                  <img
                    src={avatarSvgDataUrl(p.config)}
                    alt={p.name}
                    className="size-14 rounded-full shadow-xs transition-transform group-hover:scale-105"
                    draggable={false}
                  />
                  <span className="w-full truncate text-center text-[10.5px] font-semibold text-ink">{p.name}</span>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => setTab('design')}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary-50/70 py-2 text-xs font-bold text-primary transition hover:bg-primary-100/70"
          >
            <Sparkles className="size-3.5" /> Customize eyes, mouth, color &amp; extras →
          </button>
        </div>
      )}

      {/* TAB 2: CUSTOM DESIGN STUDIO */}
      {tab === 'design' && (
        <div className="mt-4 space-y-3.5">
          {/* Category pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {PART_TABS.map((pt) => (
              <button
                key={pt.id}
                type="button"
                onClick={() => setPart(pt.id)}
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition',
                  part === pt.id ? 'bg-primary text-white shadow-xs' : 'border border-line bg-bg/60 text-muted hover:text-navy',
                )}
              >
                {pt.label}
              </button>
            ))}
          </div>

          {/* Part options grid */}
          {part === 'color' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-line bg-bg/50 px-3 py-2">
                <span className="text-xs font-bold text-navy">Finish</span>
                <div className="flex gap-1.5">
                  {(['flat', 'glossy'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, finish: f }))}
                      className={cn(
                        'rounded-lg px-3 py-1 text-xs font-bold capitalize transition',
                        config.finish === f ? 'bg-primary text-white' : 'bg-surface text-muted hover:text-navy',
                      )}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    title={c.name}
                    aria-label={c.name}
                    onClick={() => setConfig((prev) => ({ ...prev, bg: c.hex }))}
                    className={cn(
                      'mx-auto size-9 rounded-full border-2 transition hover:scale-110',
                      config.bg === c.hex ? 'scale-110 border-navy ring-4 ring-primary-100' : 'border-white shadow-xs',
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {part === 'eyes' && (
            <div className="grid grid-cols-5 gap-2">
              {EYE_OPTIONS.map((opt) => (
                <TraitThumb
                  key={opt.id}
                  label={opt.label}
                  selected={config.eyes === opt.id}
                  cfg={{ ...config, eyes: opt.id }}
                  onClick={() => setConfig((c) => ({ ...c, eyes: opt.id }))}
                />
              ))}
            </div>
          )}

          {part === 'brows' && (
            <div className="grid grid-cols-4 gap-2">
              {BROW_OPTIONS.map((opt) => (
                <TraitThumb
                  key={opt.id}
                  label={opt.label}
                  selected={config.brows === opt.id}
                  cfg={{ ...config, brows: opt.id }}
                  onClick={() => setConfig((c) => ({ ...c, brows: opt.id }))}
                />
              ))}
            </div>
          )}

          {part === 'mouth' && (
            <div className="grid grid-cols-5 gap-2">
              {MOUTH_OPTIONS.map((opt) => (
                <TraitThumb
                  key={opt.id}
                  label={opt.label}
                  selected={config.mouth === opt.id}
                  cfg={{ ...config, mouth: opt.id }}
                  onClick={() => setConfig((c) => ({ ...c, mouth: opt.id }))}
                />
              ))}
            </div>
          )}

          {part === 'accessory' && (
            <div className="grid grid-cols-4 gap-2">
              {ACCESSORY_OPTIONS.map((opt) => (
                <TraitThumb
                  key={opt.id}
                  label={opt.label}
                  selected={config.accessory === opt.id}
                  cfg={{ ...config, accessory: opt.id }}
                  onClick={() => setConfig((c) => ({ ...c, accessory: opt.id }))}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: UPLOAD REAL PHOTO */}
      {tab === 'upload' && (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-line bg-bg/50 px-4 py-6 text-center">
          <p className="text-sm font-semibold text-navy">
            {uploadPreview ? 'Photo ready! Click Save avatar below.' : 'Upload a JPG, PNG, or WebP photo'}
          </p>
          <p className="mt-1 text-xs text-muted">Automatically cropped to a crisp square for your profile &amp; top bar.</p>
          <Button type="button" variant="outline" size="sm" className="mt-4 rounded-full" onClick={() => fileInput.current?.click()}>
            <ImagePlus className="size-4" /> {uploadPreview ? 'Choose another photo' : 'Choose photo from device'}
          </Button>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFilePick(e.target.files?.[0])} />
        </div>
      )}

      {error && <p className="mt-3 text-center text-xs font-medium text-danger">{error}</p>}
    </Dialog>
  )
}

function TraitThumb({
  label,
  selected,
  cfg,
  onClick,
}: {
  label: string
  selected: boolean
  cfg: AvatarConfig
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-center gap-1 rounded-2xl border p-1.5 transition',
        selected ? 'border-primary bg-primary-50/75 ring-2 ring-primary/25' : 'border-line bg-bg/40 hover:border-primary-200 hover:bg-surface',
      )}
    >
      <img src={avatarSvgDataUrl(cfg)} alt={label} className="size-11 rounded-full" draggable={false} />
      <span className="w-full truncate text-center text-[10px] font-semibold text-ink">{label}</span>
    </button>
  )
}
