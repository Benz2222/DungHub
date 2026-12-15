/**
 * A picture skin: the user's own pictures standing in for the drawn animals, on this machine only.
 * The dev server reads the list from a private folder (see vite.config.ts); a build never contains it.
 */
export interface Skin {
  file: string
  /** Shown when the mouse rests on it. */
  name: string
  where: 'water' | 'sand'
  side: 'left' | 'right'
  /** Percent from the left or right edge. */
  x: number
  /** On water: vh below the horizon. On sand: vh above the bottom. */
  y: number
  /** Pixels on a computer. */
  width: number
  /** Drifts back and forth on the waves. */
  surf: boolean
  /** Kept on a phone, at a smaller size. */
  phone: boolean
}

/** What the dev server answers: the entries of skins.json and every picture in the folder. */
export interface SkinList { skins: unknown; files: string[] }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const num = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)
const nameOf = (file: string) => file.replace(/\.[a-z]+$/i, '').replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

/** Places for pictures that are in the folder but not in skins.json, taken in turn: water, sand, water, sand. */
const freeSpots: Pick<Skin, 'where' | 'side' | 'x' | 'y'>[] = [
  { where: 'water', side: 'left', x: 30, y: 12 },
  { where: 'sand', side: 'left', x: 26, y: 10 },
  { where: 'water', side: 'right', x: 28, y: 3 },
  { where: 'sand', side: 'right', x: 34, y: 2 },
  { where: 'water', side: 'left', x: 48, y: 6 },
  { where: 'sand', side: 'left', x: 52, y: 14 },
]

const spot = (i: number) => freeSpots[i % freeSpots.length] ?? { where: 'sand', side: 'left', x: 10, y: 4 }

function readEntry(entry: unknown, files: Set<string>): Skin | null {
  if (!isRecord(entry) || typeof entry.file !== 'string' || !files.has(entry.file)) return null
  return {
    file: entry.file,
    name: typeof entry.name === 'string' ? entry.name : nameOf(entry.file),
    where: entry.where === 'water' ? 'water' : 'sand',
    side: entry.side === 'right' ? 'right' : 'left',
    x: num(entry.x, 10),
    y: num(entry.y, 4),
    width: num(entry.width, 140),
    surf: entry.surf === true,
    phone: entry.phone === true,
  }
}

/**
 * The skins to draw: every valid entry of skins.json whose picture exists, then every other picture
 * in a free spot. So a new picture in the folder shows up without touching any code.
 */
export function placeSkins(list: SkinList): Skin[] {
  const files = new Set(list.files)
  const entries = Array.isArray(list.skins) ? list.skins : []
  const placed = entries.map((entry) => readEntry(entry, files)).filter((skin): skin is Skin => skin !== null)
  const taken = new Set(placed.map((skin) => skin.file))
  const extra = list.files
    .filter((file) => !taken.has(file))
    .map((file, i): Skin => ({ file, name: nameOf(file), ...spot(i), width: 140, surf: false, phone: false }))
  return [...placed, ...extra]
}
