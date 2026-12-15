import type { CSSProperties } from 'react'
import { spread } from './spread'
import type { SkyTime } from './time'

interface Cloud { width: number; top: string; seconds: number; delay: number }

/** Four puffy clouds at different heights and speeds, layered as in the mockup. */
const clouds: Cloud[] = [
  { width: 220, top: '8vh', seconds: 140, delay: -30 },
  { width: 150, top: '16vh', seconds: 190, delay: -120 },
  { width: 300, top: '3vh', seconds: 230, delay: -170 },
  { width: 120, top: '22vh', seconds: 160, delay: -60 },
]

/** One cloud: six soft circles of different sizes side by side. */
function Puffs({ cloud, index }: { cloud: Cloud; index: number }) {
  const count = 6
  return Array.from({ length: count }, (_, i) => {
    const size = cloud.width * (0.32 + spread(i, index) * 0.28)
    const left = (i / (count - 1)) * (cloud.width - size)
    const top = (cloud.width * 0.42 - size) * (0.35 + spread(i, index + 9) * 0.5)
    return <i key={i} style={{ width: size, height: size, left, top }} />
  })
}

const stars = Array.from({ length: 50 }, (_, i) => ({ left: spread(i, 1) * 100, top: spread(i, 2) * 30, delay: spread(i, 3) * 3 }))

const gulls = [
  { width: 40, top: '14vh', seconds: 34, delay: -4 },
  { width: 28, top: '19vh', seconds: 42, delay: -18 },
  { width: 34, top: '10vh', seconds: 38, delay: -27 },
]

function Gull({ width, top, seconds, delay }: (typeof gulls)[number]) {
  return (
    <div className="bs-gull" style={{ width, top, animationDuration: `${seconds}s`, animationDelay: `${delay}s` }}>
      <svg viewBox="0 0 60 22" focusable="false">
        <path className="bs-gull-body" d="M2 12C12 2 22 4 30 13 38 4 48 2 58 12 48 8 38 10 30 18 22 10 12 8 2 12Z" />
        <path className="bs-gull-tip" d="M2 12C6 8 9 7 12 7M58 12c-4-4-7-5-10-5" />
      </svg>
    </div>
  )
}

/** The sky: a gradient, a sun with a halo (the moon at night), stars at night, two flares by day. */
export function Sky({ sky }: { sky: SkyTime }) {
  return (
    <>
      <div className="bs-sky" />
      {sky === 'night' && stars.map((star, i) => <i key={i} className="bs-star" style={{ left: `${star.left}%`, top: `${star.top}vh`, animationDelay: `-${star.delay.toFixed(2)}s` }} />)}
      <div className={sky === 'night' ? 'bs-sun bs-moon' : 'bs-sun'} />
      {sky !== 'night' && <><div className="bs-flare bs-f1" /><div className="bs-flare bs-f2" /></>}
    </>
  )
}

/** Clouds and gulls go over the horizon and the ship, so they are drawn after the sea. */
export function SkyFliers() {
  return (
    <>
      {clouds.map((cloud, i) => (
        <div key={i} className="bs-cloud" style={{ '--w': `${cloud.width}px`, top: cloud.top, animationDuration: `${cloud.seconds}s`, animationDelay: `${cloud.delay}s` } as CSSProperties}>
          <Puffs cloud={cloud} index={i} />
        </div>
      ))}
      {gulls.map((gull, i) => <Gull key={i} {...gull} />)}
    </>
  )
}
