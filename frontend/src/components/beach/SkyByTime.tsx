import type { SkyTime } from './time'

/** Fixed star positions (a spread-out sequence, so every render agrees). */
const stars = Array.from({ length: 40 }, (_, i) => ({ left: (i * 61.8) % 100, top: (i * 37.3) % 92, delay: (i * 0.37) % 2.5 }))

function Gull({ className }: { className: string }) {
  return <svg className={`gull ${className}`} viewBox="0 0 40 14" focusable="false"><path d="M2 10Q10 0 20 9Q30 0 38 10" /></svg>
}

function Kite() {
  return (
    <svg className="kite" viewBox="0 0 70 140" focusable="false">
      <path className="kite-body" d="M35 2 66 40 35 84 4 40Z" />
      <path className="kite-line" d="M35 2v82M4 40h62M35 84q-10 14 0 26t0 28" />
      <path className="kite-bow" d="M28 100l14 4M28 120l14 4" />
    </svg>
  )
}

/** The sky above the sea. Its colours follow the hour through [data-sky] in tokens.css. */
export function SkyByTime({ sky }: { sky: SkyTime }) {
  return (
    <div className="scene-sky" data-time={sky}>
      {sky === 'night' && (
        <div className="stars">
          {stars.map((star, i) => <i key={i} style={{ left: `${star.left}%`, top: `${star.top}%`, animationDelay: `-${star.delay}s` }} />)}
        </div>
      )}
      <i className={sky === 'night' ? 'moon' : 'scene-sun'} />
      <i className="cloud c1" />
      <i className="cloud c2" />
      <Gull className="g1" />
      <Gull className="g2" />
      <Kite />
    </div>
  )
}
