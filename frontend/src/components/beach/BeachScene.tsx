import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Shore } from '../Sea'
import { useTheme } from '../theme'
import { SandFloaties, SeaFloaties, Starfriend } from './Floaties'
import { useMood } from './mood'
import { SandProps } from './SandProps'
import { Ship } from './Ship'
import { SkyByTime } from './SkyByTime'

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

/** A gentle line across 2400 units, so sliding it by half looks endless. */
function swell(step: number) {
  return `M0 7q${step / 2} -7 ${step} 0${` t${step} 0`.repeat(2400 / step - 1)}`
}

/** Fixed spots for the glints on the water, spread out so every render agrees. */
const glints = Array.from({ length: 16 }, (_, i) => ({ left: (i * 61.8) % 95, top: 8 + ((i * 47.1) % 80), width: 14 + ((i * 7) % 30), delay: (i * 0.41) % 3 }))

/** Light glinting on the water and two slow swells. */
function SeaLights() {
  return (
    <>
      <div className="sea-glints">{glints.map((g, i) => <i key={i} style={{ left: `${g.left}%`, top: `${g.top}%`, width: g.width, animationDelay: `-${g.delay}s` }} />)}</div>
      <svg className="swell sw1" viewBox="0 0 2400 14" preserveAspectRatio="none" focusable="false"><path d={swell(100)} /></svg>
      <svg className="swell sw2" viewBox="0 0 2400 14" preserveAspectRatio="none" focusable="false"><path d={swell(120)} /></svg>
    </>
  )
}

/**
 * The beach behind the sign-in screen, laid out as docs/wireframes/00-dang-nhap-song-dong.html.
 * All decoration: hidden from screen readers and out of the tab order. Only the animals take the mouse.
 */
export function BeachScene() {
  const { sky } = useTheme()
  const mood = useMood()
  const visible = usePageVisible()
  const [skinned, setSkinned] = useState(false)
  const onSkins = useCallback((on: boolean) => setSkinned(on), [])

  const classes = ['beach-scene', mood && `mood-${mood}`, skinned && 'skinned', !visible && 'resting'].filter(Boolean).join(' ')
  return (
    <div className={classes} aria-hidden>
      <SkyByTime sky={sky} />
      <div className="scene-sea"><SeaLights /></div>
      <div className="scene-sand" />
      <div className="scene-wet" />
      <div className="scene-shore"><Shore /></div>
      {/* A fresh ship when the tab comes back, so it picks up the clock again. */}
      {visible && <Ship />}
      <SandProps />
      <SeaFloaties />
      <SandFloaties />
      <Starfriend />
      {PictureSkins && <Suspense fallback={null}><PictureSkins onReady={onSkins} /></Suspense>}
    </div>
  )
}
