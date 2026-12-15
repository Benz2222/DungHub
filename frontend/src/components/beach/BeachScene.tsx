import { useEffect, useState } from 'react'
import { useMood } from './mood'
import { Horizon } from './Horizon'
import { PokemonSkins, skins } from './PokemonSkins'
import { Sand, SandFloor } from './Sand'
import { Sea } from './Sea'
import { Ship } from './Ship'
import { Shore } from './Shore'
import { Sky, SkyFliers } from './Sky'
import { SvgFilters } from './SvgFilters'
import { useTimeOfDay } from './TimeOfDay'

/** Is there a Pokemon on the beach, and does the Poke Ball take the place of the beach ball. */
const skinned = skins.some((skin) => skin.where !== 'ball')
const ownBall = skins.some((skin) => skin.where === 'ball')

/** False while the tab is hidden, so the scene can rest. */
function usePageVisible() {
  const [visible, setVisible] = useState(() => !document.hidden)
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return visible
}

/**
 * The beach behind the sign-in screen, painted as private/00-dang-nhap-pokemon-v2.html (see docs/ui-design.md).
 * One layer over the whole screen; every piece in it is placed on its own. All decoration: hidden from
 * screen readers and out of the tab order. Only the Pokemon take the mouse.
 */
export function BeachScene() {
  const sky = useTimeOfDay()
  const mood = useMood()
  const visible = usePageVisible()

  const classes = ['bs-scene', mood && `bs-mood-${mood}`, skinned && 'bs-skinned', !visible && 'bs-resting'].filter(Boolean).join(' ')
  return (
    <div className={classes} aria-hidden>
      <SvgFilters />
      <Sky sky={sky} />
      <Horizon />
      <Sea sky={sky} />
      <SandFloor />
      <Shore />
      <Sand sky={sky} ownBall={ownBall} />
      <div className="bs-tint" />
      <SkyFliers />
      {/* A fresh ship when the tab comes back, so it picks up the clock again. */}
      {visible && <Ship />}
      <PokemonSkins />
    </div>
  )
}
