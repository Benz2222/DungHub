import { useEffect, useState, type CSSProperties } from 'react'
import { Critter } from './Critter'
import { placeSkins, type Skin } from './skins'

/** Where the dev server serves the private pictures. Only `npm run dev` answers it. */
const base = '/__skins/'

/** What the scene needs to know: are there animals, and does a picture replace the beach ball. */
export interface SkinsFound { animals: boolean; ball: boolean }

function place(skin: Skin): CSSProperties {
  const style: Record<string, string> = {
    [skin.side]: `${skin.x}%`,
    width: `clamp(${skin.min}px, ${skin.vw}vw, ${skin.max}px)`,
  }
  if (skin.where === 'water') style.top = `calc(var(--horizon) + ${skin.y}vh)`
  else style.bottom = `${skin.y}vh`
  if (skin.phone) {
    style['--phone-x'] = `${skin.phone.x}%`
    style['--phone-width'] = `${skin.phone.width}px`
  }
  return style
}

const picture = (skin: Skin) => <img src={base + encodeURIComponent(skin.file)} alt="" title={skin.name} draggable={false} />

/**
 * Dev only (loaded behind import.meta.env.DEV, so a build leaves it out). Puts the pictures from the
 * private folder on the beach: in the sea they bob with ripples, on the sand they breathe on a shadow.
 * Hover makes them hop, a click sends out sparks and hearts. A "ball" picture rolls in place of the beach ball.
 */
export default function PokemonSkins({ onReady }: { onReady: (found: SkinsFound) => void }) {
  const [skins, setSkins] = useState<Skin[]>([])

  useEffect(() => {
    const abort = new AbortController()
    fetch(`${base}list`, { signal: abort.signal })
      .then(async (response) => (response.ok ? placeSkins(await response.json() as Parameters<typeof placeSkins>[0]) : []))
      .catch(() => [])
      .then((found) => {
        if (abort.signal.aborted) return
        setSkins(found)
        onReady({ animals: found.some((skin) => skin.where !== 'ball'), ball: found.some((skin) => skin.where === 'ball') })
      })
      .catch(() => undefined)
    return () => abort.abort()
  }, [onReady])

  return skins.map((skin) => skin.where === 'ball'
    ? <div key={skin.file} className="bs-ball bs-skin-ball">{picture(skin)}</div>
    : (
      <Critter
        key={skin.file}
        className={`bs-skin bs-from-${skin.side} bs-on-${skin.where}${skin.surf ? ' bs-surf' : ''}${skin.phone ? ' bs-on-phone' : ''}`}
        style={place(skin)}
      >
        {picture(skin)}
      </Critter>
    ))
}
