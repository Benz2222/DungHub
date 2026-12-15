/**
 * A picture skin: the user's own pictures on the beach, on this machine only.
 * The dev server reads the list from a private folder (see vite.config.ts); a build never contains it.
 */
export interface Skin {
  file: string
  /** Shown when the mouse rests on it. */
  name: string
  /** In the sea, on the sand, or the ball that rolls on the sand (in place of the beach ball). */
  where: 'water' | 'sand' | 'ball'
  side: 'left' | 'right'
  /** Percent from the left or right edge. */
  x: number
  /** On water: vh below the horizon. On sand: vh above the bottom. */
  y: number
  /** Width on a computer: at least min px, grows with the screen (vw), at most max px. */
  min: number
  vw: number
  max: number
  /** Drifts back and forth on the waves. */
  surf: boolean
  /** Kept on a phone, at this spot and width; null hides it there. */
  phone: { x: number; width: number } | null
}

/** What the dev server answers: the entries of skins.json and every picture in the folder. */
export interface SkinList { skins: unknown; files: string[] }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const num = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)
const nameOf = (file: string) => file.replace(/\.[a-z]+$/i, '').replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

type Spot = Pick<Skin, 'where' | 'side' | 'x' | 'y'>

/** Places for pictures that are in the folder but not in skins.json, taken in turn: water, sand, water, sand. */
const freeSpots: Spot[] = [
  { where: 'water', side: 'left', x: 30, y: 12 },
  { where: 'sand', side: 'left', x: 28, y: 10 },
  { where: 'water', side: 'right', x: 28, y: 3 },
  { where: 'sand', side: 'right', x: 40, y: 2 },
  { where: 'water', side: 'left', x: 48, y: 6 },
  { where: 'sand', side: 'left', x: 52, y: 14 },
]

const spot = (i: number): Spot => freeSpots[i % freeSpots.length] ?? { where: 'sand', side: 'left', x: 10, y: 4 }

function sized(max: number, entry: Record<string, unknown> = {}) {
  return { min: num(entry.min, Math.round(max * 0.65)), vw: num(entry.vw, Math.round(max / 1.5) / 10), max }
}

function readPhone(value: unknown, x: number, max: number): Skin['phone'] {
  if (value === true) return { x, width: Math.round(max * 0.62) }
  if (!isRecord(value)) return null
  return { x: num(value.x, x), width: num(value.width, Math.round(max * 0.62)) }
}

function readEntry(entry: unknown, files: Set<string>): Skin | null {
  if (!isRecord(entry) || typeof entry.file !== 'string' || !files.has(entry.file)) return null
  const x = num(entry.x, 10)
  const max = num(entry.width, 140)
  return {
    file: entry.file,
    name: typeof entry.name === 'string' ? entry.name : nameOf(entry.file),
    where: entry.where === 'water' || entry.where === 'ball' ? entry.where : 'sand',
    side: entry.side === 'right' ? 'right' : 'left',
    x,
    y: num(entry.y, 4),
    ...sized(max, entry),
    surf: entry.surf === true,
    phone: entry.where === 'ball' ? null : readPhone(entry.phone, x, max),
  }
}

/**
 * The skins to draw: every valid entry of skins.json whose picture exists, then every other picture
 * in a free spot. So a new picture in the folder shows up without touching any code.
 * Only the first ball counts; there is one ball on the beach.
 */
export function placeSkins(list: SkinList): Skin[] {
  const files = new Set(list.files)
  const entries = Array.isArray(list.skins) ? list.skins : []
  const placed = entries.map((entry) => readEntry(entry, files)).filter((skin): skin is Skin => skin !== null)
  const balls = placed.filter((skin) => skin.where === 'ball')
  const kept = placed.filter((skin) => skin.where !== 'ball' || skin === balls[0])
  const taken = new Set(placed.map((skin) => skin.file))
  const extra = list.files
    .filter((file) => !taken.has(file))
    .map((file, i): Skin => ({ file, name: nameOf(file), ...spot(i), ...sized(140), surf: false, phone: null }))
  return [...kept, ...extra]
}
