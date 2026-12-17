/**
 * Expressive doodle-face Avatar Engine for AZONE employees.
 * Produces crisp 256x256 SVGs (for instant live preview) and rasterizes them
 * to compact 256x256 PNG data URLs accepted directly by PUT /azone/me/avatar.
 */

export type AvatarFinish = 'flat' | 'glossy'
export type AvatarEyes =
  | 'sideLashes'
  | 'goofy'
  | 'happy'
  | 'wink'
  | 'star'
  | 'heart'
  | 'sleepy'
  | 'dizzy'
  | 'deadpan'
  | 'sparkle'
export type AvatarBrows = 'tilted' | 'thick' | 'raised' | 'worried' | 'angry' | 'arched' | 'none'
export type AvatarMouth = 'drool' | 'grin' | 'tongue' | 'smirk' | 'cat' | 'ooh' | 'squiggle' | 'smile' | 'buck' | 'whistle'
export type AvatarAccessory = 'none' | 'blush' | 'freckles' | 'shades' | 'glasses' | 'sailor' | 'crown' | 'headphones'

export type AvatarConfig = {
  bg: string
  finish: AvatarFinish
  eyes: AvatarEyes
  brows: AvatarBrows
  mouth: AvatarMouth
  accessory: AvatarAccessory
}

export const AVATAR_COLORS = [
  { id: 'periwinkle', hex: '#5B65F5', name: 'Periwinkle' },
  { id: 'sky', hex: '#38BDF8', name: 'Sky' },
  { id: 'cobalt', hex: '#2563EB', name: 'Cobalt' },
  { id: 'mint', hex: '#2DD4BF', name: 'Mint' },
  { id: 'emerald', hex: '#10B981', name: 'Emerald' },
  { id: 'lime', hex: '#84CC16', name: 'Lime' },
  { id: 'sunshine', hex: '#FACC15', name: 'Sunshine' },
  { id: 'peach', hex: '#FDBA74', name: 'Peach' },
  { id: 'tangerine', hex: '#FB923C', name: 'Tangerine' },
  { id: 'coral', hex: '#FB7185', name: 'Coral' },
  { id: 'berry', hex: '#EC4899', name: 'Berry' },
  { id: 'lavender', hex: '#A78BFA', name: 'Lavender' },
  { id: 'crimson', hex: '#EF4444', name: 'Crimson' },
  { id: 'slate', hex: '#475569', name: 'Slate' },
] as const

export const EYE_OPTIONS: { id: AvatarEyes; label: string }[] = [
  { id: 'sideLashes', label: 'Side-Eye' },
  { id: 'goofy', label: 'Goofy' },
  { id: 'happy', label: 'Happy' },
  { id: 'wink', label: 'Wink' },
  { id: 'star', label: 'Starry' },
  { id: 'heart', label: 'Hearts' },
  { id: 'sleepy', label: 'Sleepy' },
  { id: 'dizzy', label: 'Dizzy' },
  { id: 'deadpan', label: 'Bored' },
  { id: 'sparkle', label: 'Sparkle' },
]

export const BROW_OPTIONS: { id: AvatarBrows; label: string }[] = [
  { id: 'tilted', label: 'Quirky' },
  { id: 'thick', label: 'Chunky' },
  { id: 'raised', label: 'Raised' },
  { id: 'worried', label: 'Worried' },
  { id: 'angry', label: 'Spicy' },
  { id: 'arched', label: 'Arched' },
  { id: 'none', label: 'None' },
]

export const MOUTH_OPTIONS: { id: AvatarMouth; label: string }[] = [
  { id: 'drool', label: 'Drool' },
  { id: 'grin', label: 'Big Grin' },
  { id: 'tongue', label: 'Tongue' },
  { id: 'smirk', label: 'Smirk' },
  { id: 'cat', label: 'Cat :3' },
  { id: 'ooh', label: 'Ooh!' },
  { id: 'squiggle', label: 'Wobbly' },
  { id: 'smile', label: 'Sweet' },
  { id: 'buck', label: 'Toothy' },
  { id: 'whistle', label: 'Whistle' },
]

export const ACCESSORY_OPTIONS: { id: AvatarAccessory; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'blush', label: 'Blush' },
  { id: 'freckles', label: 'Freckles' },
  { id: 'shades', label: 'Shades' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'sailor', label: 'Sailor Cap' },
  { id: 'crown', label: 'Crown' },
  { id: 'headphones', label: 'Music' },
]

export const AVATAR_PRESETS: { name: string; config: AvatarConfig }[] = [
  {
    name: 'Side-Eye Drool',
    config: { bg: '#5B65F5', finish: 'flat', eyes: 'sideLashes', brows: 'tilted', mouth: 'drool', accessory: 'none' },
  },
  {
    name: 'Sunny Grin',
    config: { bg: '#FACC15', finish: 'flat', eyes: 'happy', brows: 'arched', mouth: 'grin', accessory: 'blush' },
  },
  {
    name: 'Cool Shades',
    config: { bg: '#2DD4BF', finish: 'glossy', eyes: 'deadpan', brows: 'raised', mouth: 'smirk', accessory: 'shades' },
  },
  {
    name: 'Starstruck',
    config: { bg: '#FB7185', finish: 'flat', eyes: 'star', brows: 'raised', mouth: 'ooh', accessory: 'blush' },
  },
  {
    name: 'Cheeky Wink',
    config: { bg: '#38BDF8', finish: 'glossy', eyes: 'wink', brows: 'tilted', mouth: 'tongue', accessory: 'freckles' },
  },
  {
    name: 'Captain AZone',
    config: { bg: '#2563EB', finish: 'glossy', eyes: 'sparkle', brows: 'thick', mouth: 'smile', accessory: 'sailor' },
  },
  {
    name: 'Sleepy Mood',
    config: { bg: '#A78BFA', finish: 'flat', eyes: 'sleepy', brows: 'worried', mouth: 'whistle', accessory: 'none' },
  },
  {
    name: 'Cat Vibe',
    config: { bg: '#FDBA74', finish: 'flat', eyes: 'sparkle', brows: 'none', mouth: 'cat', accessory: 'blush' },
  },
  {
    name: 'Smart Chic',
    config: { bg: '#10B981', finish: 'flat', eyes: 'goofy', brows: 'arched', mouth: 'smile', accessory: 'glasses' },
  },
  {
    name: 'Spicy Grump',
    config: { bg: '#FB923C', finish: 'flat', eyes: 'deadpan', brows: 'angry', mouth: 'squiggle', accessory: 'none' },
  },
  {
    name: 'Heart Eyes',
    config: { bg: '#EC4899', finish: 'glossy', eyes: 'heart', brows: 'raised', mouth: 'grin', accessory: 'blush' },
  },
  {
    name: 'Royal Vibes',
    config: { bg: '#5B65F5', finish: 'glossy', eyes: 'sideLashes', brows: 'raised', mouth: 'smirk', accessory: 'crown' },
  },
]

const INK = '#0E1117'

function renderBrows(brows: AvatarBrows): string {
  switch (brows) {
    case 'tilted':
      // Bold chunky tilted capsule brows matching the reference
      return `
        <ellipse cx="90" cy="79" rx="19" ry="9" transform="rotate(-8 90 79)" fill="${INK}"/>
        <ellipse cx="154" cy="74" rx="20" ry="9" transform="rotate(-14 154 74)" fill="${INK}"/>
      `
    case 'thick':
      return `
        <rect x="64" y="70" width="44" height="14" rx="7" fill="${INK}"/>
        <rect x="148" y="70" width="44" height="14" rx="7" fill="${INK}"/>
      `
    case 'raised':
      return `
        <path d="M64 78 Q86 60 108 74" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
        <path d="M148 74 Q170 60 192 78" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
      `
    case 'worried':
      return `
        <path d="M64 84 Q86 78 106 66" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
        <path d="M150 66 Q170 78 192 84" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
      `
    case 'angry':
      return `
        <path d="M64 68 L112 88" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
        <path d="M192 68 L144 88" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
      `
    case 'arched':
      return `
        <path d="M68 80 Q88 66 106 78" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
        <path d="M150 78 Q168 66 188 80" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      `
    case 'none':
      return ''
  }
}

function renderEyes(eyes: AvatarEyes): string {
  switch (eyes) {
    case 'sideLashes':
      // Expressive oval eyes looking right with cute comic eyelashes (matches reference!)
      return `
        <g stroke="${INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M55 110 L44 98 M66 104 L60 90 M79 102 L78 88" fill="none"/>
          <path d="M174 100 L176 84 M188 102 L195 88 M200 109 L211 98" fill="none"/>
          <ellipse cx="80" cy="122" rx="30" ry="20" fill="#FFFFFF"/>
          <ellipse cx="174" cy="119" rx="33" ry="22" fill="#FFFFFF"/>
        </g>
        <ellipse cx="96" cy="123" rx="6.5" ry="10.5" fill="${INK}"/>
        <ellipse cx="192" cy="120" rx="7" ry="11" fill="${INK}"/>
        <circle cx="94" cy="119" r="2.2" fill="#FFFFFF"/>
        <circle cx="190" cy="116" r="2.3" fill="#FFFFFF"/>
      `
    case 'goofy':
      return `
        <circle cx="88" cy="122" r="26" fill="#FFFFFF" stroke="${INK}" stroke-width="6"/>
        <circle cx="168" cy="120" r="22" fill="#FFFFFF" stroke="${INK}" stroke-width="6"/>
        <circle cx="95" cy="124" r="9.5" fill="${INK}"/>
        <circle cx="160" cy="117" r="8.5" fill="${INK}"/>
        <circle cx="92" cy="120" r="3" fill="#FFFFFF"/>
        <circle cx="157" cy="113" r="2.6" fill="#FFFFFF"/>
      `
    case 'happy':
      return `
        <path d="M64 128 Q88 96 112 128" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
        <path d="M144 128 Q168 96 192 128" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
      `
    case 'wink':
      return `
        <circle cx="88" cy="122" r="21" fill="#FFFFFF" stroke="${INK}" stroke-width="6"/>
        <circle cx="92" cy="122" r="10" fill="${INK}"/>
        <circle cx="88" cy="117" r="3.5" fill="#FFFFFF"/>
        <path d="M146 124 Q168 104 192 124" fill="none" stroke="${INK}" stroke-width="9.5" stroke-linecap="round"/>
      `
    case 'star':
      return `
        <path d="M88 94 L95 112 L114 114 L99 126 L104 145 L88 134 L72 145 L77 126 L62 114 L81 112 Z" fill="#FDE047" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M168 94 L175 112 L194 114 L179 126 L184 145 L168 134 L152 145 L157 126 L142 114 L161 112 Z" fill="#FDE047" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      `
    case 'heart':
      return `
        <path d="M88 144 C64 126 56 106 71 96 C80 90 88 100 88 106 C88 100 96 90 105 96 C120 106 112 126 88 144 Z" fill="#FF3B6B" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M168 144 C144 126 136 106 151 96 C160 90 168 100 168 106 C168 100 176 90 185 96 C200 106 192 126 168 144 Z" fill="#FF3B6B" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      `
    case 'sleepy':
      return `
        <path d="M62 120 Q88 136 114 120" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
        <path d="M142 120 Q168 136 194 120" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      `
    case 'dizzy':
      return `
        <g fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round">
          <path d="M88 122 C88 115 98 115 98 123 C98 134 78 135 76 122 C74 106 104 103 108 121"/>
          <path d="M168 122 C168 115 178 115 178 123 C178 134 158 135 156 122 C154 106 184 103 188 121"/>
        </g>
      `
    case 'deadpan':
      return `
        <ellipse cx="88" cy="124" rx="22" ry="15" fill="#FFFFFF" stroke="${INK}" stroke-width="5.5"/>
        <ellipse cx="168" cy="124" rx="22" ry="15" fill="#FFFFFF" stroke="${INK}" stroke-width="5.5"/>
        <circle cx="88" cy="126" r="7.5" fill="${INK}"/>
        <circle cx="168" cy="126" r="7.5" fill="${INK}"/>
        <path d="M62 115 H114 M142 115 H194" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      `
    case 'sparkle':
      return `
        <circle cx="88" cy="122" r="19" fill="${INK}"/>
        <circle cx="168" cy="122" r="19" fill="${INK}"/>
        <circle cx="82" cy="114" r="6.5" fill="#FFFFFF"/>
        <circle cx="162" cy="114" r="6.5" fill="#FFFFFF"/>
        <circle cx="95" cy="129" r="3" fill="#FFFFFF"/>
        <circle cx="175" cy="129" r="3" fill="#FFFFFF"/>
      `
  }
}

function renderMouth(mouth: AvatarMouth): string {
  switch (mouth) {
    case 'drool':
      // Maroon arched open mouth + quirky green drool drip (exact reference!)
      return `
        <path d="M104 196 Q146 168 188 196 Z" fill="#8A2D36" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
        <path d="M106 196 Q146 188 186 196 L186 202 L175 202 L175 224 C175 231 163 231 163 224 L163 202 L106 202 Z" fill="#70A824" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
      `
    case 'grin':
      return `
        <path d="M84 166 Q128 176 172 166 C172 208 152 220 128 220 C104 220 84 208 84 166 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
        <path d="M98 205 Q128 192 158 205 Q144 218 128 218 Q112 218 98 205 Z" fill="#F43F5E"/>
      `
    case 'tongue':
      return `
        <path d="M90 174 Q128 206 166 174" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
        <path d="M114 186 V210 C114 222 142 222 142 210 V186 Z" fill="#FB7185" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
        <line x1="128" y1="190" x2="128" y2="210" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      `
    case 'smirk':
      return `<path d="M96 186 Q134 196 168 172" fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>`
    case 'cat':
      return `
        <path d="M98 178 Q113 196 128 178 Q143 196 158 178" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
      `
    case 'ooh':
      return `<ellipse cx="128" cy="188" rx="18" ry="22" fill="#8A2D36" stroke="${INK}" stroke-width="6"/>`
    case 'squiggle':
      return `<path d="M86 190 Q100 176 114 190 T142 190 T170 190" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`
    case 'smile':
      return `<path d="M94 176 Q128 208 162 176" fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>`
    case 'buck':
      return `
        <path d="M92 176 Q128 190 164 176" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
        <rect x="112" y="182" width="15" height="18" rx="3" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
        <rect x="129" y="182" width="15" height="18" rx="3" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
      `
    case 'whistle':
      return `<circle cx="136" cy="188" r="11" fill="#8A2D36" stroke="${INK}" stroke-width="5.5"/>`
  }
}

function renderAccessory(accessory: AvatarAccessory): string {
  switch (accessory) {
    case 'blush':
      return `
        <ellipse cx="64" cy="154" rx="18" ry="10" fill="#FB7185" opacity="0.55"/>
        <ellipse cx="192" cy="154" rx="18" ry="10" fill="#FB7185" opacity="0.55"/>
      `
    case 'freckles':
      return `
        <g fill="${INK}" opacity="0.45">
          <circle cx="58" cy="150" r="3"/><circle cx="70" cy="156" r="2.8"/><circle cx="62" cy="162" r="2.5"/>
          <circle cx="198" cy="150" r="3"/><circle cx="186" cy="156" r="2.8"/><circle cx="194" cy="162" r="2.5"/>
        </g>
      `
    case 'shades':
      return `
        <g stroke="${INK}" stroke-width="6" stroke-linejoin="round">
          <path d="M44 106 H116 L110 144 C106 150 64 150 56 144 Z" fill="#111827"/>
          <path d="M140 106 H212 L200 144 C192 150 150 150 146 144 Z" fill="#111827"/>
          <path d="M116 116 Q128 110 140 116" fill="none"/>
        </g>
        <path d="M58 114 L76 114 L64 136 L54 136 Z" fill="#FFFFFF" opacity="0.28"/>
        <path d="M154 114 L172 114 L160 136 L150 136 Z" fill="#FFFFFF" opacity="0.28"/>
      `
    case 'glasses':
      return `
        <g fill="rgba(255,255,255,0.22)" stroke="${INK}" stroke-width="6.5">
          <circle cx="86" cy="122" r="31"/>
          <circle cx="170" cy="122" r="31"/>
          <path d="M117 122 Q128 115 139 122" fill="none"/>
        </g>
      `
    case 'sailor':
      return `
        <g stroke="${INK}" stroke-width="5.5" stroke-linejoin="round">
          <path d="M62 56 Q128 10 194 56 L186 72 Q128 58 70 72 Z" fill="#FFFFFF"/>
          <path d="M66 64 Q128 50 190 64 L188 74 Q128 60 68 74 Z" fill="#1557E0"/>
          <circle cx="128" cy="36" r="8" fill="#FACC15"/>
        </g>
      `
    case 'crown':
      return `
        <path d="M74 62 L64 20 L102 42 L128 14 L154 42 L192 20 L182 62 Z" fill="#FACC15" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
        <circle cx="128" cy="46" r="6" fill="#EF4444"/>
        <circle cx="96" cy="49" r="5" fill="#38BDF8"/>
        <circle cx="160" cy="49" r="5" fill="#38BDF8"/>
      `
    case 'headphones':
      return `
        <path d="M32 134 C32 58 224 58 224 134" fill="none" stroke="#1E293B" stroke-width="14" stroke-linecap="round"/>
        <rect x="16" y="106" width="26" height="58" rx="13" fill="#0F172A" stroke="#38BDF8" stroke-width="5"/>
        <rect x="214" y="106" width="26" height="58" rx="13" fill="#0F172A" stroke="#38BDF8" stroke-width="5"/>
      `
    case 'none':
      return ''
  }
}

export function buildAvatarSvg(cfg: AvatarConfig): string {
  const glossyOverlay =
    cfg.finish === 'glossy'
      ? `
        <ellipse cx="96" cy="64" rx="74" ry="44" fill="url(#avShine)" transform="rotate(-18 96 64)"/>
        <circle cx="128" cy="128" r="126" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="6"/>
      `
      : ''

  // Blush/freckles go beneath eyes/mouth; hats/glasses go on top
  const underAcc = cfg.accessory === 'blush' || cfg.accessory === 'freckles' ? renderAccessory(cfg.accessory) : ''
  const overAcc = cfg.accessory !== 'blush' && cfg.accessory !== 'freckles' ? renderAccessory(cfg.accessory) : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
    <defs>
      <radialGradient id="avShine" cx="50%" cy="20%" r="70%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.52"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="avDepth" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.16"/>
        <stop offset="65%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.18"/>
      </radialGradient>
    </defs>
    <rect width="256" height="256" fill="${cfg.bg}"/>
    ${cfg.finish === 'glossy' ? '<rect width="256" height="256" fill="url(#avDepth)"/>' : ''}
    ${glossyOverlay}
    ${underAcc}
    ${renderBrows(cfg.brows)}
    ${renderEyes(cfg.eyes)}
    ${renderMouth(cfg.mouth)}
    ${overAcc}
  </svg>`
}

export function avatarSvgDataUrl(cfg: AvatarConfig): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildAvatarSvg(cfg))}`
}

/** Rasterize the custom SVG avatar cleanly to a 256x256 PNG data URL for PUT /azone/me/avatar. */
export async function avatarToPngDataUrl(cfg: AvatarConfig): Promise<string> {
  const svg = buildAvatarSvg(cfg)
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not render avatar'))
      el.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, 256, 256)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function randomAvatarConfig(): AvatarConfig {
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]
  return {
    bg: pick(AVATAR_COLORS).hex,
    finish: Math.random() > 0.45 ? 'flat' : 'glossy',
    eyes: pick(EYE_OPTIONS).id,
    brows: pick(BROW_OPTIONS).id,
    mouth: pick(MOUTH_OPTIONS).id,
    accessory: Math.random() > 0.45 ? pick(ACCESSORY_OPTIONS).id : 'none',
  }
}
