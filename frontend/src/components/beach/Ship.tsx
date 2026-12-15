import { useState } from 'react'
import { shipLap, shipProgress } from './time'

/**
 * A little ship crossing the sea, one lap every 180 seconds. The lap starts from the clock
 * (a negative animation delay), so after a reload it is still where it was. Lights come on at night.
 */
export function Ship() {
  const [delay] = useState(() => shipProgress(Date.now()) * shipLap)
  return (
    <div className="ship" style={{ animationDelay: `-${delay.toFixed(1)}s`, animationDuration: `${shipLap}s` }}>
      <svg className="ship-bob" viewBox="0 0 160 110" focusable="false">
        <circle className="smoke" cx="104" cy="14" r="8" />
        <circle className="smoke s2" cx="104" cy="14" r="8" />
        <circle className="smoke s3" cx="104" cy="14" r="8" />
        <path className="wake" d="M2 96q10-6 20 0M-14 100q10-6 20 0" />
        <rect className="ship-funnel" x="96" y="18" width="16" height="30" rx="3" />
        <rect className="ship-white" x="96" y="22" width="16" height="7" />
        <rect className="ship-cabin" x="44" y="40" width="80" height="30" rx="8" />
        {[62, 84, 106].map((x) => <circle key={x} className="ship-window" cx={x} cy="55" r="6" />)}
        {[62, 84, 106].map((x) => <circle key={x} className="lamp" cx={x} cy="55" r="5" />)}
        <path className="ship-flag" d="M58 40V20l22 10Z" />
        <path className="ship-hull" d="M14 70h138l-16 26H30Z" />
        <path className="ship-stripe" d="M22 80h122" />
        <circle className="ship-eye" cx="128" cy="86" r="2.500" />
        <circle className="ship-eye" cx="138" cy="86" r="2.500" />
        <path className="ship-smile" d="M129 91q4 3 8 0" />
      </svg>
    </div>
  )
}
