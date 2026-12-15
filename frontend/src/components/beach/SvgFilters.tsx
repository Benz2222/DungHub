/**
 * Shared SVG filters and gradients for the beach. Colours come from the --beach-* tokens,
 * so the same shapes turn to sunset or night with the body class.
 */
const stop = (offset: string, colour: string) => <stop offset={offset} style={{ stopColor: `var(${colour})` }} />

export function SvgFilters() {
  return (
    <svg className="bs-defs" width="0" height="0" focusable="false">
      <defs>
        {/* Grains of sand */}
        <filter id="bs-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -.75" result="dots" />
          <feFlood style={{ floodColor: 'var(--beach-grain)' }} />
          <feComposite in2="dots" operator="in" />
        </filter>
        {/* The ragged, lace-like edge of the foam */}
        <filter id="bs-lace" x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".035 .3" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="14" />
        </filter>
        {/* Light rippling on the shallow water */}
        <filter id="bs-caustic">
          <feTurbulence type="turbulence" baseFrequency=".02 .06" numOctaves="2" seed="2" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.3" result="light" />
          <feFlood style={{ floodColor: 'var(--beach-caustic)' }} />
          <feComposite in2="light" operator="in" />
        </filter>
        <linearGradient id="bs-trunk" x1="0" x2="1">{stop('0', '--beach-trunk-1')}{stop('.45', '--beach-trunk-2')}{stop('1', '--beach-trunk-3')}</linearGradient>
        <linearGradient id="bs-leaf" x1="0" y1="0" x2="0" y2="1">{stop('0', '--beach-leaf-1')}{stop('.6', '--beach-leaf-2')}{stop('1', '--beach-leaf-3')}</linearGradient>
        <linearGradient id="bs-leaf2" x1="0" y1="0" x2="0" y2="1">{stop('0', '--beach-leaf-4')}{stop('1', '--beach-leaf-5')}</linearGradient>
        <radialGradient id="bs-coco" cx=".35" cy=".35">{stop('0', '--beach-coco-1')}{stop('1', '--beach-coco-2')}</radialGradient>
        <linearGradient id="bs-island" x1="0" y1="0" x2="0" y2="1">{stop('0', '--beach-island-top')}{stop('1', '--beach-island-low')}</linearGradient>
        <linearGradient id="bs-umbrella-red" x1="0" y1="0" x2="0" y2="1">{stop('0', '--beach-umbrella-red-1')}{stop('1', '--beach-umbrella-red-2')}</linearGradient>
        <linearGradient id="bs-umbrella-white" x1="0" y1="0" x2="0" y2="1">{stop('0', '--beach-umbrella-white-1')}{stop('1', '--beach-umbrella-white-2')}</linearGradient>
        <radialGradient id="bs-shell-pink" cx=".5" cy=".9">{stop('0', '--beach-shell-pink-1')}{stop('1', '--beach-shell-pink-2')}</radialGradient>
        <radialGradient id="bs-shell-cream" cx=".5" cy=".9">{stop('0', '--beach-shell-cream-1')}{stop('1', '--beach-shell-cream-2')}</radialGradient>
        <radialGradient id="bs-starfish" cx=".5" cy=".45">{stop('0', '--beach-starfish-1')}{stop('1', '--beach-starfish-2')}</radialGradient>
        <radialGradient id="bs-ball-shine" cx=".35" cy=".3">
          <stop offset="0" style={{ stopColor: 'var(--beach-ball-white)', stopOpacity: 0.9 }} />
          <stop offset=".5" style={{ stopColor: 'var(--beach-ball-white)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>
    </svg>
  )
}
