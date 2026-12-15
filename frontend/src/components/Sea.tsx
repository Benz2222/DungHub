import { Creature, Floatie } from './Creatures'

/** Scenery. All of it is decoration: hidden from screen readers and never in the way of a click. */

/** Three periods of the same wave, so sliding by one period (1440 units) looks endless. */
function wavePath(top: number, height: number, half: number) {
  const steps = Array.from({ length: 4320 / half - 1 }, () => `t${half} 0`)
  return `M0 ${top}q${half / 2} ${-height} ${half} 0${steps.join('')}V90H0Z`
}
const back = wavePath(34, 26, 240)
const front = wavePath(52, 20, 180)

export function Waves({ layer }: { layer: 'back' | 'front' }) {
  return (
    <svg className={`waves ${layer}`} viewBox="0 0 4320 90" preserveAspectRatio="none" aria-hidden focusable="false">
      <path d={layer === 'back' ? back : front} />
    </svg>
  )
}

/** Clouds and two gulls crossing the sky. */
export function Sky() {
  return (
    <div className="sky-life" aria-hidden>
      <i className="cloud c1" />
      <i className="cloud c2" />
      <svg className="gull" viewBox="0 0 40 14" focusable="false"><path d="M2 10Q10 0 20 9Q30 0 38 10" /></svg>
      <svg className="gull g2" viewBox="0 0 40 14" focusable="false"><path d="M2 10Q10 0 20 9Q30 0 38 10" /></svg>
    </div>
  )
}

/** Light glinting on the water. */
export function Sparkles() {
  return <div className="sparkles" aria-hidden>{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
}

/** Where the water meets the sand: two waves that run up the beach and back. */
export function Shore() {
  return (
    <div className="shore" aria-hidden>
      <svg className="wash far" viewBox="0 0 1200 100" preserveAspectRatio="none" focusable="false">
        <path className="wash-water" d="M0 0H1200V52C1140 70 1080 40 1010 60S880 78 810 56 680 40 600 62 460 82 390 58 260 44 190 64 60 76 0 54Z" />
        <path className="wash-foam" d="M0 54C60 76 120 50 190 64S320 40 390 58 530 82 600 62 740 40 810 56 940 80 1010 60 1140 70 1200 52" />
      </svg>
      <svg className="wash near" viewBox="0 0 1200 100" preserveAspectRatio="none" focusable="false">
        <path className="wash-water" d="M0 0H1200V46C1130 62 1060 34 990 52S850 70 780 48 650 30 570 54 440 72 360 50 230 36 160 56 50 64 0 44Z" />
        <path className="wash-foam" d="M0 44C50 64 100 40 160 56S290 32 360 50 490 76 570 54 710 30 780 48 920 72 990 52 1130 62 1200 46" />
      </svg>
    </div>
  )
}

function Shell({ className }: { className: string }) {
  return (
    <svg className={`seashell ${className}`} viewBox="0 0 26 22" focusable="false">
      <path className="seashell-body" d="M13 20 3.5 12.5C1.5 7 6.5 2 13 2s11.5 5 9.5 10.5Z" />
      <path className="seashell-line" d="M13 19V5M13 19 7.5 5.5M13 19l5.5-13.5M13 19 4 10M13 19l9-9" />
    </svg>
  )
}

function Starfish({ className }: { className: string }) {
  return <svg className={`starfish ${className}`} viewBox="0 0 34 34" focusable="false"><path d="m17 2 4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1Z" /></svg>
}

function Ball() {
  return (
    <svg className="ball" viewBox="0 0 46 46" focusable="false">
      <circle className="ball-white" cx="23" cy="23" r="20" />
      <path className="ball-red" d="M23 3a20 20 0 0 1 0 40c-8-10-8-30 0-40Z" />
      <path className="ball-blue" d="M3 23h40" />
      <circle className="ball-edge" cx="23" cy="23" r="20" />
    </svg>
  )
}

function Umbrella() {
  return (
    <svg className="umbrella" viewBox="0 0 200 200" focusable="false">
      <path className="umbrella-pole" d="M104 60 92 196" />
      <path className="umbrella-yellow" d="M8 78C20 30 70 6 120 14s80 44 76 84C170 80 150 80 130 90 112 72 92 70 72 78 56 64 32 64 8 78Z" />
      <path className="umbrella-rib" d="M72 78C76 50 92 26 120 14M130 90c6-30 4-56-10-76" />
      <path className="umbrella-orange" d="M72 78C56 64 32 64 8 78 20 30 70 6 120 14 92 26 76 50 72 78Z" />
    </svg>
  )
}

function Towel() {
  return (
    <svg className="towel" viewBox="0 0 170 40" focusable="false">
      <path className="towel-body" d="M10 8h150l-8 28H18Z" />
      <path className="towel-stripe" d="M40 8l-6 28M70 8l-3 28M100 8v28M130 8l3 28" />
    </svg>
  )
}

/** The end of every page: waves on the sand, shells, a ball and an umbrella. */
export function Beach() {
  return (
    <div className="beach-end" aria-hidden>
      <Shore />
      <div className="sand">
        <Shell className="s1" />
        <Shell className="s2" />
        <Starfish className="st1" />
        <Ball />
        <Towel />
        <Umbrella />
      </div>
    </div>
  )
}

/** The whole beach behind the sign-in screen, with every animal out for the day. */
export function BeachScene() {
  return (
    <div className="beach-scene" aria-hidden>
      <div className="scene-sky"><i className="hero-sun" /><Sky /></div>
      <div className="scene-sea">
        <Sparkles />
        <Floatie name="turtle" colours="orange" className="f-turtle" />
        <Floatie name="puffer" colours="mint" className="f-puffer" />
      </div>
      <Creature name="whale" className="f-whale" />
      <div className="scene-sand">
        <Shore />
        <Shell className="s1" />
        <Shell className="s2" />
        <Shell className="s3" />
        <Starfish className="st1" />
        <Ball />
        <Towel />
        <Umbrella />
        <Floatie name="crab" colours="blue" onWater={false} className="f-crab" />
        <Creature name="octopus" className="f-octo" />
      </div>
    </div>
  )
}
