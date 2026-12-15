import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { BeachScene } from '../../components/beach/BeachScene'
import { Creature } from '../../components/Creatures'
import { ThemeButton } from '../../components/ThemeButton'
import { MusicControls } from '../music/Music'
import { AuthCard, type View } from './AuthCard'

type Opener = 'sign-in' | 'register'

/** A link ending in #dang-nhap opens the sign-in card straight away. */
export const signInHash = '#dang-nhap'

/**
 * Laid out as docs/wireframes/00-dang-nhap-song-dong.html. The page opens on the beach alone;
 * "Đăng nhập" or "Đăng ký" in the top bar brings up the card.
 */
export function LoginPage() {
  const [view, setView] = useState<View>('sign-in')
  const [open, setOpen] = useState(() => window.location.hash === signInHash)
  const panel = useId()
  const card = useRef<HTMLElement>(null)
  const top = useRef<HTMLElement>(null)
  const buttons = useRef<Partial<Record<Opener, HTMLButtonElement | null>>>({})
  const opener = useRef<Opener>('sign-in')
  const lit: Opener | null = open ? (view === 'register' ? 'register' : 'sign-in') : null

  const close = useCallback(() => {
    setOpen(false)
    buttons.current[opener.current]?.focus()
  }, [])

  function press(target: Opener) {
    if (lit === target) return close()
    opener.current = target
    setView(target)
    setOpen(true)
  }

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash !== signInHash) return
      opener.current = 'sign-in'
      setView('sign-in')
      setOpen(true)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // The first box gets the focus whenever the card opens or shows another form.
  useEffect(() => {
    if (open) card.current?.querySelector<HTMLInputElement>('input')?.focus()
  }, [open, view])

  // Esc, or a click on the beach outside the card, closes it. The top bar handles its own clicks.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    const onPointer = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Element) || card.current?.contains(target) || top.current?.contains(target)) return
      // The animals answer clicks with hearts; that is not a click "on the beach".
      if (target.closest('.bs-critter')) return
      // Keeps the mouse from moving the focus away from the button that close() focuses.
      event.preventDefault()
      close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open, close])

  const openerButton = (target: Opener, label: string) => (
    <button
      type="button"
      ref={(button) => { buttons.current[target] = button }}
      aria-expanded={lit === target}
      aria-controls={open ? panel : undefined}
      onClick={() => press(target)}
    >
      {label}
    </button>
  )

  return (
    <div className="login">
      <BeachScene />
      <header className="login-top" ref={top}>
        <h1 className="brand"><Creature name="whale" />DungHub</h1>
        <div className="login-bar">
          <ThemeButton />
          <MusicControls />
          <div className="login-tabs">
            {openerButton('sign-in', 'Đăng nhập')}
            {openerButton('register', 'Đăng ký')}
          </div>
        </div>
      </header>
      <main className="login-main">
        {open && <AuthCard id={panel} ref={card} view={view} onView={setView} onClose={close} />}
      </main>
    </div>
  )
}
