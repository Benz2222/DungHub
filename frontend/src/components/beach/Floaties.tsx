import type { CSSProperties } from 'react'
import { Creature, Floatie } from '../Creatures'
import { Critter } from './Critter'

function WavingStarfish() {
  return (
    <svg viewBox="0 0 120 110" focusable="false">
      <path className="pal-body" d="M60 8l13 30 32 3-24 21 8 32-29-17-29 17 8-32-24-21 32-3Z" />
      <path className="pal-body arm" d="M81 62l24-21-32-3" />
      <g className="cr-plain"><circle className="cr-line-fill" cx="50" cy="52" r="4.500" /><circle className="cr-white" cx="51.500" cy="50.500" r="1.500" /></g>
      <g className="cr-plain"><circle className="cr-line-fill" cx="70" cy="52" r="4.500" /><circle className="cr-white" cx="71.500" cy="50.500" r="1.500" /></g>
      <ellipse className="cr-blush" cx="44" cy="61" rx="4" ry="2.500" />
      <ellipse className="cr-blush" cx="76" cy="61" rx="4" ry="2.500" />
      <path className="pal-smile" d="M55 60q5 6 10 0" />
    </svg>
  )
}

/** The drawn animals from Creatures.tsx, each with a habit: the turtle looks around, the puffer puffs up, the whale spouts, the crab walks. */
export function SeaFloaties() {
  return (
    <>
      <Critter className="f-turtle on-water" blink={4}><Floatie name="turtle" colours="orange" /></Critter>
      <Critter className="f-puffer on-water" blink={5.3}><Floatie name="puffer" colours="mint" /></Critter>
      <Critter className="f-whale" blink={6.6}>
        <Creature name="whale">
          <circle className="drop" cx="66" cy="16" r="5" style={{ '--dx': '-10px' } as CSSProperties} />
          <circle className="drop d2" cx="70" cy="14" r="4" style={{ '--dx': '2px' } as CSSProperties} />
          <circle className="drop d3" cx="74" cy="16" r="5" style={{ '--dx': '12px' } as CSSProperties} />
        </Creature>
      </Critter>
    </>
  )
}

export function SandFloaties() {
  return (
    <>
      <Critter className="f-crab" blink={7.9}><Floatie name="crab" colours="blue" onWater={false} /></Critter>
      <Critter className="f-octo" blink={9.2}><Creature name="octopus" /></Critter>
    </>
  )
}

/** A starfish that waves; it stays even when the picture skin is on. */
export function Starfriend() {
  return <Critter className="p-star" blink={4.6}><WavingStarfish /></Critter>
}
