import { useEffect, useState, type CSSProperties } from 'react'
import { Critter } from './Critter'
import { placeSkins, type Skin, type SkinList } from './skins'

/** Where the dev server serves the private pictures. Only `npm run dev` answers it. */
const base = '/__skins/'

function place(skin: Skin): CSSProperties {
  const style: Record<string, string | number> = {
    [skin.side]: `${skin.x}%`,
    width: skin.width,
    '--phone-width': `${Math.round(skin.width * 0.62)}px`,
  }
  if (skin.where === 'water') style.top = `calc(var(--horizon) + ${skin.y}vh)`
  else style.bottom = `${skin.y}vh`
  return style
}

/**
 * Dev only (loaded behind import.meta.env.DEV, so a build leaves it out). Draws the pictures from the
 * private folder in place of the drawn animals, with the same hop, shake and hearts.
 * Tells the scene once pictures are there, so it can hide the drawn animals.
 */
export default function PokemonSkins({ onReady }: { onReady: (on: boolean) => void }) {
  const [skins, setSkins] = useState<Skin[]>([])

  useEffect(() => {
    const abort = new AbortController()
    fetch(`${base}list`, { signal: abort.signal })
      .then(async (response) => (response.ok ? placeSkins(await response.json() as SkinList) : []))
      .catch(() => [])
      .then((found) => {
        if (abort.signal.aborted) return
        setSkins(found)
        onReady(found.length > 0)
      })
      .catch(() => undefined)
    return () => abort.abort()
  }, [onReady])

  return skins.map((skin, i) => (
    <Critter
      key={skin.file}
      className={`skin on-${skin.where}${skin.surf ? ' surf' : ''}${skin.phone ? ' on-phone' : ''}`}
      blink={4 + i * 1.3}
      style={place(skin)}
    >
      <img src={base + encodeURIComponent(skin.file)} alt="" title={skin.name} draggable={false} />
    </Critter>
  ))
}
