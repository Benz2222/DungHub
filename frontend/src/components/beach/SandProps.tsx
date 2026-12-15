import { Ball, Shell, Starfish, Towel, Umbrella } from '../Sea'

function Palm() {
  return (
    <svg className="palm" viewBox="0 0 190 300" focusable="false">
      <path className="palm-edge" d="M70 300C80 220 96 140 122 72" />
      <path className="palm-trunk" d="M70 300C80 220 96 140 122 72" />
      <g className="palm-leaves">
        <path className="leaf" d="M122 72C90 40 40 46 14 76 52 62 88 66 122 72Z" />
        <path className="leaf dark" d="M122 72C140 30 176 22 190 40 162 42 140 56 122 72Z" />
        <path className="leaf" d="M122 72C160 66 186 92 186 120 164 96 142 84 122 72Z" />
        <path className="leaf dark" d="M122 72C108 30 76 6 44 12 80 26 104 48 122 72Z" />
        <circle className="coconut" cx="116" cy="80" r="9" />
        <circle className="coconut" cx="130" cy="82" r="8" />
      </g>
    </svg>
  )
}

function Castle() {
  return (
    <svg className="castle" viewBox="0 0 150 110" focusable="false">
      <path className="castle-dark" d="M10 108V60h22v12h12V60h22v12h12V60h22v48Z" />
      <path className="castle-light" d="M48 108V40h20v-8h10v8h20v68Z" />
      <path className="castle-door" d="M64 108V88a9 9 0 0 1 18 0v20Z" />
      <path className="castle-pole" d="M73 32V6" />
      <path className="castle-flag" d="M73 6h24l-6 7 6 7H73Z" />
      <path className="castle-dark" d="M110 108V70h28v38Z" />
    </svg>
  )
}

/** Six steps walking up from the water. */
function Footprints() {
  return (
    <div className="footprints">
      {Array.from({ length: 6 }, (_, i) => <i key={i} style={{ left: `${22 + i * 3.2}%`, bottom: `${6 + (i % 2) * 2 + i * 1.2}vh`, rotate: `${-20 + i * 3}deg` }} />)}
    </div>
  )
}

/** Everything lying on the sand that is not an animal. */
export function SandProps() {
  return (
    <>
      <Palm />
      <Castle />
      <Footprints />
      <Shell className="s1" />
      <Shell className="s2" />
      <Shell className="s3" />
      <Starfish className="st1" />
      <Ball />
      <Towel />
      <Umbrella />
    </>
  )
}
