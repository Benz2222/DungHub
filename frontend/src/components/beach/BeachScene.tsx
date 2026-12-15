import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useMood } from './mood'
import type { SkinsFound } from './PokemonSkins'
import { Horizon } from './Horizon'
import { Sand, SandFloor } from './Sand'
import { Sea } from './Sea'
import { Ship } from './Ship'
import { Shore } from './Shore'
import { Sky, SkyFliers } from './Sky'
import { SvgFilters } from './SvgFilters'
import { useTimeOfDay } from './TimeOfDay'

/** The picture skin exists only on the dev server: in a build this is null and the module is dropped. */
const PictureSkins = import.meta.env.DEV ? lazy(() => import('./PokemonSkins')) : null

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
 * screen readers and out of the tab order. Only the pictures of the dev skin take the mouse.
 */
export function BeachScene() {
  const sky = useTimeOfDay()
  const mood = useMood()
  const visible = usePageVisible()
  const [found, setFound] = useState<SkinsFound>({ animals: false, ball: false })
  const onSkins = useCallback((next: SkinsFound) => setFound(next), [])

  const classes = ['bs-scene', mood && `bs-mood-${mood}`, found.animals && 'bs-skinned', !visible && 'bs-resting'].filter(Boolean).join(' ')
  return (
    <div className={classes} aria-hidden>
      <SvgFilters />
      <Sky sky={sky} />
      <Horizon />
      <Sea sky={sky} />
      <SandFloor />
      <Shore />
      <Sand sky={sky} ownBall={found.ball} />
      <div className="bs-tint" />
      <SkyFliers />
      {/* A fresh ship when the tab comes back, so it picks up the clock again. */}
      {visible && <Ship />}
      {PictureSkins && <Suspense fallback={null}><PictureSkins onReady={onSkins} /></Suspense>}
    </div>
  )
}
