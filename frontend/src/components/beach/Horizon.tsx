/** Where the sky meets the sea: a faint island and a light haze. */
export function Horizon() {
  return (
    <>
      <svg className="bs-island" viewBox="0 0 560 60" preserveAspectRatio="none" focusable="false">
        <path className="bs-island-land" d="M0 60V38C40 30 70 10 120 12s80 18 120 16 70-20 110-18 60 22 110 26 50 10 100 24v0Z" />
        <path className="bs-island-ridge" d="M90 20c4-8 10-12 16-10M300 14c5-7 12-9 18-6" />
      </svg>
      <div className="bs-haze" />
    </>
  )
}
