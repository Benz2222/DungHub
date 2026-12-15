import type { CSSProperties } from 'react'
import list from '../../assets/skins/skins.json'
import { Critter } from './Critter'
import { placeSkins, type Skin } from './skins'

/**
 * Every picture in src/assets/skins, bundled by Vite (hashed file names under /assets). A new picture in
 * that folder shows up on its own; a line in skins.json puts it in a chosen spot.
 */
const urls: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../assets/skins/*.{webp,png,svg}', { eager: true, query: '?url', import: 'default' }))
    .map(([path, url]) => [path.split('/').pop() ?? path, url]),
)

export const skins: Skin[] = placeSkins({ skins: list, files: Object.keys(urls) })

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

const picture = (skin: Skin) => <img src={urls[skin.file]} alt="" title={skin.name} draggable={false} />

/**
 * The Pokemon on the beach: in the sea they bob with ripples, on the sand they breathe on a shadow.
 * Hover makes them hop, a click sends out sparks and hearts. A "ball" picture rolls in place of the beach ball.
 */
export function PokemonSkins() {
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
