import { useState } from 'react'
import { shipLap, shipProgress } from './time'

const upper = [45, 54, 63]
const lower = [36, 46, 56, 66, 76, 86]
/** The windows that light up at night. */
const lit = [[45, 21], [54, 21], [36, 32], [56, 32], [76, 32]]

/**
 * A white passenger ship on the horizon, one crossing every 180 seconds. The crossing starts from the
 * clock (a negative animation delay), so after a reload it is still where it was. Windows light up at night.
 */
export function Ship() {
  const [delay] = useState(() => shipProgress(Date.now()) * shipLap)
  return (
    <div className="bs-ship" style={{ animationDelay: `-${delay.toFixed(1)}s`, animationDuration: `${shipLap}s` }}>
      <svg viewBox="0 0 130 70" overflow="visible" focusable="false">
        <circle className="bs-smoke" cx="84" cy="8" r="7" />
        <circle className="bs-smoke bs-smoke-2" cx="84" cy="8" r="7" />
        <circle className="bs-smoke bs-smoke-3" cx="84" cy="8" r="7" />
        <rect className="bs-funnel" x="78" y="10" width="13" height="18" rx="2" />
        <rect className="bs-funnel-band" x="78" y="12" width="13" height="4" />
        <path className="bs-ship-white" d="M30 28h72v12H30Z" />
        <path className="bs-ship-deck" d="M40 18h44v10H40Z" />
        <g className="bs-ship-window">
          {upper.map((x) => <rect key={`u${x}`} x={x} y="21" width="5" height="4" rx="1" />)}
          {lower.map((x) => <rect key={`l${x}`} x={x} y="32" width="5" height="4" rx="1" />)}
        </g>
        <g className="bs-lamp">{lit.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="5" height="4" rx="1" />)}</g>
        <path className="bs-hull" d="M10 40h116l-12 16H22Z" />
        <path className="bs-hull-white" d="M12 42h112" />
        <path className="bs-hull-red" d="M18 50h100" />
        <path className="bs-wake" d="M-30 58q14-3 30 0t30 0" />
      </svg>
    </div>
  )
}
