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

export function Bubbles() {
  return <div className="bubbles" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
}

/** Sand, coral and weed along the bottom of the page. */
export function Seabed() {
  return (
    <div className="seabed" aria-hidden>
      <svg className="reef left" viewBox="0 0 360 150" focusable="false">
        <path className="weed" d="M40 150c-14-26 12-40 0-66s10-34 4-58c18 24 4 40 14 62s-6 38 2 62ZM72 150c-8-18 10-30 2-48s8-26 4-40c14 18 2 30 10 46s-4 28 2 42Z" />
        <path className="coral" d="M150 150v-34c-22 0-30-14-28-36a7 7 0 0 1 14 0c0 14 4 21 14 22V58a8 8 0 0 1 16 0v62c12-1 17-8 17-24a7 7 0 0 1 14 0c1 24-9 38-31 38v16Z" />
        <path className="coral two" d="M236 150c-4-36-18-30-18-52a6 6 0 0 1 12 0c0 10 6 12 10 20 2-18-4-26-2-42a6 6 0 0 1 12 1c-1 14 4 24 3 41 5-7 10-9 11-18a6 6 0 0 1 12 1c-1 22-16 18-20 49Z" />
        <path className="star" d="m312 112 6 11 12 2-9 9 2 12-11-5-11 5 2-12-9-9 12-2Z" />
      </svg>
      <svg className="reef right" viewBox="0 0 360 150" focusable="false">
        <path className="coral two" d="M96 150c0-20-16-22-16-42a22 22 0 0 1 22-22 26 26 0 0 1 50-6 24 24 0 0 1 38 20c0 26-18 28-18 50Z" />
        <path className="weed" d="M236 150c-12-30 12-44 2-72s10-40 4-66c20 28 4 48 14 72s-8 42 2 66ZM276 150c-8-20 10-32 2-52s8-28 4-44c14 20 2 34 10 50s-4 30 2 46Z" />
        <path className="coral" d="M322 150v-24c-14 0-20-10-18-26a6 6 0 0 1 12 0c0 8 2 12 6 13V82a7 7 0 0 1 14 0v42c8-1 10-6 10-16a6 6 0 0 1 12 0c1 17-6 27-22 28v14Z" />
      </svg>
      <svg className="sand" viewBox="0 0 1440 60" preserveAspectRatio="none" focusable="false">
        <path d="M0 30C180 4 360 8 560 26s380 22 560 4 240-12 320 0v30H0Z" />
      </svg>
    </div>
  )
}
