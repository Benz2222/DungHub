import { createPortal } from 'react-dom'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'

interface Puff { id: number; x: number; y: number }

/** A bolt, a blue heart and a spark (and a bubble), drawn here so their colours come from tokens.css. */
const shapes = ['bolt', 'heart', 'spark', 'heart', 'bubble'] as const

function Shape({ kind }: { kind: (typeof shapes)[number] }) {
  if (kind === 'bolt') return <svg viewBox="0 0 24 24" focusable="false"><path className="bs-fx-bolt" d="M14 1 4 14h7l-2 9 11-14h-7Z" /></svg>
  if (kind === 'heart') return <svg viewBox="0 0 24 22" focusable="false"><path className="bs-fx-heart" d="M12 21 3 12C-1 8 1 2 6.500 2c2.500 0 4.500 1.500 5.500 3.500C13 3.500 15 2 17.500 2 23 2 25 8 21 12Z" /></svg>
  if (kind === 'bubble') return <svg viewBox="0 0 24 24" focusable="false"><circle className="bs-fx-bubble" cx="12" cy="12" r="9" /><circle className="bs-fx-shine" cx="9" cy="9" r="2.500" /></svg>
  return <svg viewBox="0 0 24 24" focusable="false"><path className="bs-fx-spark" d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" /></svg>
}

/**
 * One animal on the beach (a picture of the dev skin). It is decoration (no focus, nothing for a screen reader),
 * but it answers the mouse: a hop on hover and a puff of sparks and hearts on a click.
 */
export function Critter({ className, style, children }: { className: string; style?: CSSProperties; children: ReactNode }) {
  const [puffs, setPuffs] = useState<Puff[]>([])
  const next = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  function burst(event: MouseEvent) {
    const puff = { id: next.current++, x: event.clientX, y: event.clientY }
    setPuffs((all) => [...all, puff])
    timers.current.push(window.setTimeout(() => setPuffs((all) => all.filter((p) => p.id !== puff.id)), 1400))
  }

  return (
    <div className={`bs-critter ${className}`} style={style} onClick={burst}>
      {children}
      {/* In the body, because a moving (transformed) parent would shift a fixed position. */}
      {puffs.map((puff) => createPortal(
        <span key={puff.id} className="bs-puff" style={{ left: puff.x, top: puff.y }} aria-hidden>
          {shapes.map((kind, i) => <i key={i} style={{ '--dx': `${(i - 2) * 18}px`, animationDelay: `${i * 60}ms` } as CSSProperties}><Shape kind={kind} /></i>)}
        </span>,
        document.body,
        String(puff.id),
      ))}
    </div>
  )
}
