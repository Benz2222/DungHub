import type { ReactNode } from 'react'

/** Five original sea animals, one per page. Every colour is a --cr-* variable from tokens.css. */
export type CreatureName = 'whale' | 'turtle' | 'crab' | 'octopus' | 'puffer'

function Face({ left, right, y, mouth = 5 }: { left: number; right: number; y: number; mouth?: number }) {
  const middle = (left + right) / 2
  return (
    <>
      {[left, right].map((x) => (
        <g key={x} className="cr-plain">
          <circle className="cr-line-fill" cx={x} cy={y} r="5.5" />
          <circle className="cr-white" cx={x + 1.8} cy={y - 2} r="2" />
        </g>
      ))}
      <ellipse className="cr-plain cr-blush" cx={left - 7} cy={y + 9} rx="5" ry="3" />
      <ellipse className="cr-plain cr-blush" cx={right + 7} cy={y + 9} rx="5" ry="3" />
      <path className="cr-none" d={`M${middle - mouth} ${y + 6}q${mouth} ${mouth + 1} ${mouth * 2} 0`} />
    </>
  )
}

const drawings: Record<CreatureName, ReactNode> = {
  whale: (
    <>
      <path className="cr-none cr-spray" d="M66 22c0-9-5-13-13-13M72 22c0-9 5-13 13-13" />
      <path className="cr-blue" d="M14 72C14 43 40 28 72 28c30 0 46 17 53 33 7-2 10-9 9-18-9-1-15-7-15-17 9-2 17 2 20 9 4-7 12-10 20-7-1 11-7 16-15 17 1 27-11 55-49 60-46 5-81-5-81-33Z" />
      <path className="cr-pale" d="M14.500 76c18 8 52 4 74 29-40 4-72-5-74-29Z" />
      <path className="cr-none cr-thin" d="M36 83c3 5 5 10 6 16M54 85c5 5 8 11 10 18" />
      <path className="cr-blue-deep" d="M78 79c1 14 11 22 24 21 0-13-9-22-24-21Z" />
      <path className="cr-yellow" d="m96 33 3.500 6 7 1-5 5 1 7-6.500-3-6.500 3 1-7-5-5 7-1Z" />
      <Face left={30} right={56} y={62} />
    </>
  ),
  turtle: (
    <>
      <path className="cr-mint" d="M66 82c-4 14-16 24-30 23 0-13 9-24 22-29ZM112 84c2 12 11 20 23 20 2-12-5-21-16-26ZM134 74c8-1 14 1 18 6-6 4-13 4-19 1Z" />
      <path className="cr-purple" d="M46 80c0-32 18-50 46-50s46 18 46 50Z" />
      <path className="cr-purple-pale" d="m92 40 13 9v14l-13 8-13-8V49Z" />
      <path className="cr-none cr-thin" d="M92 40V30M105 49l13-9M105 63l17 10M79 63 62 73M79 49 66 40M92 71v9" />
      <rect className="cr-purple-pale" x="40" y="77" width="104" height="13" rx="6.500" />
      <path className="cr-mint" d="M52 82C34 88 10 80 10 58c0-15 11-24 25-24 15 0 24 11 24 25 0 10-2 18-7 23Z" />
      <path className="cr-yellow" d="M33 35c-2-8 2-14 9-16 2 7-1 13-9 16Z" />
      <Face left={24} right={46} y={57} mouth={4} />
    </>
  ),
  crab: (
    <>
      <path className="cr-none cr-leg" d="M46 84 30 94M52 92l-10 13M114 84l16 10M108 92l10 13" />
      <path className="cr-none cr-leg" d="M46 70C32 68 26 60 26 50M114 70c14-2 20-10 20-20" />
      <path className="cr-orange" d="M26 53C10 50 7 30 20 20c1 7 3 10 7 12 2-5 6-9 12-10 7 14 0 29-13 31ZM134 53c16-3 19-23 6-33-1 7-3 10-7 12-2-5-6-9-12-10-7 14 0 29 13 31Z" />
      <path className="cr-none cr-leg" d="M67 50V34M93 50V34" />
      <path className="cr-orange" d="M38 74c0-18 18-28 42-28s42 10 42 28c0 17-17 28-42 28S38 91 38 74Z" />
      <circle className="cr-white" cx="67" cy="31" r="9" />
      <circle className="cr-white" cx="93" cy="31" r="9" />
      <g className="cr-plain">
        <circle className="cr-line-fill" cx="66" cy="32" r="5" /><circle className="cr-white" cx="67.500" cy="30" r="1.800" />
        <circle className="cr-line-fill" cx="92" cy="32" r="5" /><circle className="cr-white" cx="93.500" cy="30" r="1.800" />
        <ellipse className="cr-blush" cx="53" cy="69" rx="6" ry="3.500" /><ellipse className="cr-blush" cx="107" cy="69" rx="6" ry="3.500" />
      </g>
      <path className="cr-none" d="M74 64q6 7 12 0" />
      <path className="cr-none" d="M73 84v-5h14v5" />
      <rect className="cr-yellow" x="60" y="84" width="40" height="25" rx="5" />
      <path className="cr-none" d="M60 94h15M85 94h15" />
      <rect className="cr-white" x="75" y="90" width="10" height="8" rx="2" />
    </>
  ),
  octopus: (
    <>
      <path className="cr-pink" d="M48 74c-4 16-14 18-24 14-9-3-15 6-8 12 12 9 32 6 42-8-1 12-8 13-7 19 2 7 15 5 20-12 4 14 14 15 18 0 5 17 18 19 20 12 1-6-6-7-7-19 10 14 30 17 42 8 7-6 1-15-8-12-10 4-20 2-24-14Z" />
      <path className="cr-pink" d="M40 56c0-25 17-42 40-42s40 17 40 42c0 22-14 36-40 36S40 78 40 56Z" />
      <path className="cr-plain cr-pink-pale" d="M56 34c4-7 10-11 17-12 2 4-9 8-13 15-2 3-6 1-4-3Z" />
      <Face left={65} right={95} y={58} />
      <rect className="cr-white" x="116" y="64" width="34" height="32" rx="5" />
      <path className="cr-blue" d="M116 75v-6a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v6Z" />
      <path className="cr-none" d="M125 60v7M141 60v7M123 83h5M133 83h5M123 89h5" />
    </>
  ),
  puffer: (
    <>
      <path className="cr-yellow-deep" d="M122 62c10-12 20-15 30-12-5 8-5 18 0 27-11 2-21-2-30-15Z" />
      <path className="cr-yellow-deep" d="m46 31-5-13 15 5ZM72 18l5-13 8 12ZM100 25l13-9-1 16ZM32 92l-13 8 5-16ZM56 108l-4 13 15-7ZM106 104l12 8-2-16ZM24 48l-14-2 9 13Z" />
      <path className="cr-yellow" d="M22 64c0-28 22-48 51-48s52 20 52 48-23 49-52 49-51-21-51-49Z" />
      <path className="cr-plain cr-cream" d="M27 78c22 9 70 9 92 0-7 20-25 33-46 33S34 98 27 78Z" />
      <path className="cr-yellow-deep" d="M108 62c-1 10-8 15-17 13 0-9 7-15 17-13Z" />
      <Face left={46} right={74} y={56} mouth={4} />
      <circle className="cr-yellow" cx="60" cy="93" r="19" />
      <circle className="cr-none cr-thin" cx="58" cy="94" r="5" />
      <path className="cr-none cr-thin" d="M63 83v16M59 86.500h8M53 104h12" />
    </>
  ),
}

/** Colours of a swim ring: the main colour and its stripes. */
export type RingColours = 'orange' | 'mint' | 'blue' | 'pink' | 'yellow'

const ringPath = (front: boolean) => `M14 104A70 20 0 0 ${front ? 0 : 1} 154 104`

function RingHalf({ front, colours }: { front: boolean; colours: RingColours }) {
  const d = ringPath(front)
  return (
    <g className={`ring-${colours}`}>
      <path className="ring-edge" d={d} />
      <path className="ring-main" d={d} />
      <path className="ring-stripe" d={d} />
      {front && <path className="ring-shine" d="M30 112q20 9 44 10" />}
    </g>
  )
}

/** An animal sitting in a swim ring: the back of the ring is drawn first and the front last, so the animal sits inside it. */
export function Floatie({ name, colours, onWater = true, className = '' }: { name: CreatureName; colours: RingColours; onWater?: boolean; className?: string }) {
  return (
    <svg className={`floatie ${className}`} viewBox="0 0 168 136" aria-hidden focusable="false">
      {onWater ? <ellipse className="ripple" cx="84" cy="116" rx="86" ry="14" /> : <ellipse className="shadow" cx="84" cy="128" rx="80" ry="10" />}
      <RingHalf front={false} colours={colours} />
      <g className="creature" transform="translate(0 -6)">{drawings[name]}</g>
      <RingHalf front colours={colours} />
    </svg>
  )
}

/** The ring each page's animal sits in. The whale swims on its own. */
export const ringFor: Record<CreatureName, RingColours | null> = { whale: null, turtle: 'orange', crab: 'blue', octopus: 'mint', puffer: 'pink' }

/** Decoration only, so screen readers skip it. */
export function Creature({ name, className = '', children }: { name: CreatureName; className?: string; children?: ReactNode }) {
  return <svg className={`creature ${className}`} viewBox="0 0 168 124" aria-hidden focusable="false">{drawings[name]}{children}</svg>
}

export function creatureFor(path: string): CreatureName {
  if (path.startsWith('/lo-trinh')) return 'turtle'
  if (path.startsWith('/xin-viec')) return 'crab'
  if (path.startsWith('/lich-hoc')) return 'octopus'
  if (path.startsWith('/vi')) return 'puffer'
  return 'whale'
}
