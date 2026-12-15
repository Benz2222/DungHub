/**
 * Where the waves reach the sand: wet sand that darkens as the water comes up, and two layers of wave
 * with a white lace edge (feTurbulence + feDisplacementMap) sliding up and back every 8 seconds.
 */
export function Shore() {
  return (
    <>
      <div className="bs-wet" />
      <div className="bs-wash bs-wash-back">
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" focusable="false">
          <path className="bs-water bs-water-far" d="M0 0H1200V60C1120 78 1050 52 960 70S800 92 700 66 560 48 460 72 300 94 200 66 60 56 0 70Z" />
          <path className="bs-lace" filter="url(#bs-lace)" d="M0 70C60 56 120 82 200 66S360 50 460 72 600 46 700 66 860 90 960 70 1120 78 1200 60" style={{ strokeWidth: 7, opacity: 0.85 }} />
        </svg>
      </div>
      <div className="bs-wash">
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" focusable="false">
          <path className="bs-water bs-water-near" d="M0 0H1200V52C1130 66 1040 40 950 58S790 80 690 54 540 36 440 60 290 82 190 56 50 46 0 60Z" />
          <path className="bs-water bs-water-deep" d="M0 0H1200V40C1130 52 1040 30 950 46S790 64 690 42 540 26 440 48 290 66 190 44 50 36 0 48Z" />
          <path className="bs-lace" filter="url(#bs-lace)" d="M0 60C50 46 110 72 190 56S340 36 440 60 590 34 690 54 860 78 950 58 1130 66 1200 52" style={{ strokeWidth: 10 }} />
          <path className="bs-lace" filter="url(#bs-lace)" d="M0 50C70 40 130 60 210 48S380 30 470 50 620 30 720 46 880 64 980 50 1130 56 1200 44" style={{ strokeWidth: 3, opacity: 0.7 }} />
        </svg>
      </div>
    </>
  )
}
