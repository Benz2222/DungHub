/** A small sailboat far away, bobbing on the horizon. */
function Sailboat({ left, delay }: { left: string; delay: number }) {
  return (
    <svg className="bs-sailboat" style={{ left, animationDelay: `${delay}s` }} viewBox="0 0 34 40" focusable="false">
      <path className="bs-sail-mast" d="M17 2v28" />
      <path className="bs-sail-front" d="M18 4l13 24H18Z" />
      <path className="bs-sail-back" d="M16 8 6 28h10Z" />
      <path className="bs-sail-hull" d="M4 31h28l-4 6H8Z" />
    </svg>
  )
}

/** Where the sky meets the sea: a faint island, a light haze and two sailboats. */
export function Horizon() {
  return (
    <>
      <svg className="bs-island" viewBox="0 0 560 60" preserveAspectRatio="none" focusable="false">
        <path className="bs-island-land" d="M0 60V38C40 30 70 10 120 12s80 18 120 16 70-20 110-18 60 22 110 26 50 10 100 24v0Z" />
        <path className="bs-island-ridge" d="M90 20c4-8 10-12 16-10M300 14c5-7 12-9 18-6" />
      </svg>
      <div className="bs-haze" />
      <Sailboat left="22%" delay={-1} />
      <Sailboat left="58%" delay={-2.5} />
    </>
  )
}
