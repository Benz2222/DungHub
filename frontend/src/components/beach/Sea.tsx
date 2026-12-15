import { spread } from './spread'
import type { SkyTime } from './time'

/** A wavy line 2400 units long, so sliding it by half looks endless. */
function swell(depth: number) {
  let d = 'M0 10'
  for (let x = 0; x < 2400; x += 80) d += ` q20 -${depth} 40 0 t40 0`
  return d
}

/** Three slow swells, fainter and thinner far away, brighter and faster near the shore. */
const swells = [
  { top: 18, seconds: 26, height: 10, depth: 5, width: 1.4 },
  { top: 42, seconds: 18, height: 15, depth: 7, width: 2 },
  { top: 70, seconds: 12, height: 20, depth: 9, width: 2.6 },
]

/** Where the sun (or moon) stands, in percent from the left: its path on the water goes below it. */
const lightX: Record<SkyTime, number> = { day: 84, dusk: 70, night: 82 }

interface Glint { left: number; top: number; width: number; seconds: number; delay: number; faint: boolean }

/** The glittering path under the sun, wider near the shore, then sparkles everywhere. */
export function glintsFor(sky: SkyTime): Glint[] {
  const x = lightX[sky]
  const path = Array.from({ length: sky === 'dusk' ? 60 : 34 }, (_, i): Glint => {
    const top = spread(i, 11) * 80
    return {
      left: x + (spread(i, 12) - 0.5) * (5 + top * 0.2),
      top,
      width: 10 + spread(i, 13) * 26,
      seconds: 1.6 + spread(i, 14) * 2,
      delay: spread(i, 15) * 3,
      faint: false,
    }
  })
  const scattered = Array.from({ length: 30 }, (_, i): Glint => ({
    left: spread(i, 21) * 96,
    top: spread(i, 22) * 95,
    width: 6 + spread(i, 23) * 14,
    seconds: 2 + spread(i, 24) * 3,
    delay: spread(i, 25) * 4,
    faint: true,
  }))
  return [...path, ...scattered]
}

/** The sea: deep blue at the horizon to turquoise at the shore, with the sun path, swells and caustics. */
export function Sea({ sky }: { sky: SkyTime }) {
  return (
    <div className="bs-sea">
      <div className="bs-shine" />
      <svg className="bs-caustic" viewBox="0 0 800 200" preserveAspectRatio="none" focusable="false"><rect width="800" height="200" filter="url(#bs-caustic)" /></svg>
      {swells.map((s, i) => (
        <svg key={i} className={`bs-swell bs-swell-${i + 1}`} style={{ top: `${s.top}%`, height: s.height, animationDuration: `${s.seconds}s` }} viewBox="0 0 2400 20" preserveAspectRatio="none" focusable="false">
          <path d={swell(s.depth)} style={{ strokeWidth: s.width }} />
        </svg>
      ))}
      {glintsFor(sky).map((g, i) => (
        <i
          key={i}
          className={g.faint ? 'bs-glint bs-faint' : 'bs-glint'}
          style={{ left: `${g.left.toFixed(2)}%`, top: `${g.top.toFixed(2)}%`, width: Math.round(g.width), animationDuration: `${g.seconds.toFixed(2)}s`, animationDelay: `-${g.delay.toFixed(2)}s` }}
        />
      ))}
    </div>
  )
}
