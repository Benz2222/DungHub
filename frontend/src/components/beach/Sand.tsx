import type { CSSProperties } from 'react'
import { spread } from './spread'
import type { SkyTime } from './time'

function Palm() {
  return (
    <svg className="bs-palm" viewBox="0 0 420 900" preserveAspectRatio="xMinYMax meet" focusable="false">
      <path className="bs-trunk" d="M150 900C150 700 170 470 262 150" />
      <path className="bs-bark" d="M135 820q22 6 40 0M140 740q22 6 40 0M147 660q22 6 40-2M158 580q22 4 38-4M172 500q20 4 36-4M188 420q20 4 34-6M206 340q18 2 32-6M224 262q16 2 28-6" />
      <g className="bs-leaves">
        <path fill="url(#bs-leaf)" d="M262 150C200 90 100 90 20 160 110 130 190 136 262 150Z" />
        <path fill="url(#bs-leaf2)" d="M262 150C230 60 160 10 80 0 150 40 210 90 262 150Z" />
        <path fill="url(#bs-leaf)" d="M262 150C300 70 370 40 420 50 360 80 310 110 262 150Z" />
        <path fill="url(#bs-leaf2)" d="M262 150C340 140 400 190 418 260 370 210 320 180 262 150Z" />
        <path fill="url(#bs-leaf)" d="M262 150C220 180 170 250 150 330 200 260 230 210 262 150Z" />
        <path fill="url(#bs-leaf2)" d="M262 150C290 200 300 270 290 330 270 270 262 210 262 150Z" />
        <path className="bs-vein" d="M262 150C190 130 110 128 40 156M262 150C220 90 160 40 96 10M262 150C320 100 370 70 410 58M262 150C330 160 380 200 410 250" />
        <circle cx="248" cy="168" r="17" fill="url(#bs-coco)" />
        <circle cx="272" cy="172" r="16" fill="url(#bs-coco)" />
        <circle cx="258" cy="188" r="15" fill="url(#bs-coco)" />
      </g>
    </svg>
  )
}

function Umbrella() {
  return (
    <svg className="bs-umbrella" viewBox="0 0 230 230" focusable="false">
      <path className="bs-pole" d="M118 66 104 228" />
      <path className="bs-pole-edge" d="M118 66 104 228" />
      <path fill="url(#bs-umbrella-white)" d="M8 92C22 40 74 10 128 16S226 62 222 110C190 94 168 94 148 104 128 86 104 84 82 92 62 78 36 78 8 92Z" />
      <path fill="url(#bs-umbrella-red)" d="M8 92C22 40 74 10 128 16 102 30 86 58 82 92 62 78 36 78 8 92ZM148 104C152 64 146 36 128 16 172 22 214 54 222 110 190 94 168 94 148 104Z" />
      <path className="bs-umbrella-rim" d="M8 92C22 40 74 10 128 16S226 62 222 110" />
      <circle className="bs-umbrella-cap" cx="128" cy="15" r="5" />
    </svg>
  )
}

const shellPath = 'M22 38C6 38 0 26 4 16 8 6 16 2 22 2s14 4 18 14 2 22-18 22Z'
const shellRibs = 'M22 38 10 8M22 38 16 4M22 38V3M22 38 28 4M22 38l12-30'

function Shell({ tone, className }: { tone: 'pink' | 'cream'; className: string }) {
  return (
    <svg className={`bs-prop ${className}`} viewBox="0 0 44 40" focusable="false">
      <path fill={`url(#bs-shell-${tone})`} d={shellPath} />
      <path className={`bs-ribs bs-ribs-${tone}`} d={shellRibs} />
    </svg>
  )
}

function Starfish() {
  return (
    <svg className="bs-prop bs-starfish" viewBox="0 0 50 50" focusable="false">
      <path fill="url(#bs-starfish)" d="M25 2l6 15 16 2-12 11 4 17-14-9-14 9 4-17L3 19l16-2Z" />
      <g className="bs-starfish-dots">
        {[[25, 12, 1.4], [25, 24, 1.6], [36, 21, 1.3], [14, 21, 1.3], [31, 34, 1.3], [19, 34, 1.3]].map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />)}
      </g>
    </svg>
  )
}

/** The ball in a build: a plain beach ball in six colours. */
export function BeachBall() {
  const slices = ['red', 'yellow', 'blue', 'green', 'white', 'yellow'] as const
  return (
    <svg className="bs-prop bs-ball bs-beachball" viewBox="0 0 58 58" focusable="false">
      {slices.map((colour, i) => {
        const a = (i * Math.PI) / 3
        const b = ((i + 1) * Math.PI) / 3
        const p = (angle: number) => `${(29 + 27 * Math.cos(angle)).toFixed(2)} ${(29 + 27 * Math.sin(angle)).toFixed(2)}`
        return <path key={i} className={`bs-ball-${colour}`} d={`M29 29L${p(a)}A27 27 0 0 1 ${p(b)}Z`} />
      })}
      <circle className="bs-ball-white" cx="29" cy="29" r="6" />
      <circle cx="29" cy="29" r="27" fill="url(#bs-ball-shine)" />
    </svg>
  )
}

const fireflies = Array.from({ length: 14 }, (_, i) => ({
  left: spread(i, 31) < 0.5 ? 4 + spread(i, 32) * 20 : 62 + spread(i, 32) * 30,
  top: 58 + spread(i, 33) * 36,
  seconds: 4 + spread(i, 34) * 4,
  dx: (spread(i, 35) - 0.5) * 80,
  dy: (spread(i, 36) - 0.5) * 60,
  delay: spread(i, 37) * 6,
}))

/** The sand itself with its grain. Drawn before the shore, so the waves run up over it. */
export function SandFloor() {
  return (
    <>
      <div className="bs-sand" />
      <svg className="bs-grain" viewBox="0 0 400 200" preserveAspectRatio="none" focusable="false"><rect width="400" height="200" filter="url(#bs-grain)" /></svg>
    </>
  )
}

/** On the sand: the palm, the red and white umbrella, shells, a starfish, soft shadows; fireflies at night. */
export function Sand({ sky, ownBall }: { sky: SkyTime; ownBall: boolean }) {
  return (
    <>
      <div className="bs-shadow bs-palm-shadow" />
      <Palm />
      <div className="bs-shadow bs-umbrella-shadow" />
      <Umbrella />
      <Shell tone="pink" className="bs-shell-1" />
      <Shell tone="cream" className="bs-shell-2" />
      <Starfish />
      {!ownBall && <BeachBall />}
      {sky === 'night' && fireflies.map((f, i) => (
        <i
          key={i}
          className="bs-firefly"
          style={{ left: `${f.left.toFixed(2)}%`, top: `${f.top.toFixed(2)}vh`, animationDuration: `${f.seconds.toFixed(2)}s`, animationDelay: `-${f.delay.toFixed(2)}s`, '--dx': `${f.dx.toFixed(1)}px`, '--dy': `${f.dy.toFixed(1)}px` } as CSSProperties}
        />
      ))}
    </>
  )
}
