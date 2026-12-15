import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { IconX } from '@tabler/icons-react'
import { useAuthOptions, useRegister, useSignIn } from '../../api/hooks'
import { Creature } from '../../components/Creatures'
import { BeachScene } from '../../components/Sea'
import { ThemeButton } from '../../components/ThemeButton'
import { MusicControls } from '../music/Music'
import { Field, Note, SubmitButton, text } from '../../components/ui'
import { ForgotPassword } from './ForgotPassword'

/** Passwords are sent as typed, without trimming. */
const password = (form: FormData, name = 'password') => (form.get(name) as string | null) ?? ''

type View = 'sign-in' | 'register' | 'forgot'
type Opener = 'sign-in' | 'register'

/** A link ending in #dang-nhap opens the sign-in card straight away. */
export const signInHash = '#dang-nhap'

const titles: Record<View, string> = { 'sign-in': 'Đăng nhập', register: 'Tạo tài khoản', forgot: 'Quên mật khẩu' }

/**
 * Laid out as docs/wireframes/00-dang-nhap-demo.html. The page opens on the beach alone;
 * "Đăng nhập" or "Đăng ký" in the top bar brings up the card.
 */
export function LoginPage() {
  const [view, setView] = useState<View>('sign-in')
  const [open, setOpen] = useState(() => window.location.hash === signInHash)
  const [changed, setChanged] = useState(false)
  const canSendEmail = useAuthOptions().data?.canSendEmail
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
      if (!(target instanceof Node) || card.current?.contains(target) || top.current?.contains(target)) return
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
        {open && (
          <section className="card login-card" id={panel} ref={card} role="dialog" aria-label={titles[view]}>
            <button type="button" className="login-close" aria-label="Đóng" onClick={close}><IconX size={22} aria-hidden /></button>
            {view === 'sign-in' && (
              <SignInForm changed={changed} onForgot={() => setView('forgot')}>
                <p className="login-foot">Chưa có tài khoản? <button type="button" className="link-btn" onClick={() => setView('register')}>Tạo tài khoản</button></p>
              </SignInForm>
            )}
            {view === 'sign-in' || (
              <>
                {view === 'register' ? <RegisterForm canSendEmail={canSendEmail} /> : (
                  <ForgotPassword
                    canSendEmail={canSendEmail !== false}
                    onDone={() => {
                      setChanged(true)
                      setView('sign-in')
                    }}
                  />
                )}
                <p className="login-foot">
                  {view === 'register' ? 'Đã có tài khoản? ' : 'Nhớ ra mật khẩu? '}
                  <button type="button" className="link-btn" onClick={() => setView('sign-in')}>Đăng nhập</button>
                </p>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

function Heading({ title, note }: { title: string; note: string }) {
  return (
    <div className="login-heading">
      <h2>{title}</h2>
      <p>{note}</p>
    </div>
  )
}

/** A password box with a button that shows what was typed. */
export function PasswordInput({ name, autoComplete, minLength }: { name: string; autoComplete: string; minLength?: number }) {
  const [shown, setShown] = useState(false)
  return (
    <span className="pass">
      <input name={name} type={shown ? 'text' : 'password'} autoComplete={autoComplete} minLength={minLength} maxLength={200} required />
      <button type="button" aria-pressed={shown} aria-label="Hiện mật khẩu" onClick={() => setShown(!shown)}>{shown ? 'Ẩn' : 'Hiện'}</button>
    </span>
  )
}

function SignInForm({ changed, onForgot, children }: { changed: boolean; onForgot: () => void; children: ReactNode }) {
  const signIn = useSignIn()
  return (
    <form
      className="login-form"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        signIn.mutate({ email: text(form, 'email') ?? '', password: password(form), rememberMe: form.has('remember') })
      }}
    >
      <Heading title="Chào bạn, xuống biển thôi" note="Đăng nhập để xem hôm nay cần làm gì." />
      {changed && <Note tone="green">Đã đổi mật khẩu. Đăng nhập bằng mật khẩu mới nhé.</Note>}
      <Field label="Tài khoản"><input name="email" type="email" autoComplete="username" placeholder="ten@gmail.com" required /></Field>
      <Field label="Mật khẩu"><PasswordInput name="password" autoComplete="current-password" /></Field>
      <div className="login-row">
        <label className="check"><input name="remember" type="checkbox" />Ghi nhớ trên máy này</label>
        <button type="button" className="link-btn" onClick={onForgot}>Quên mật khẩu?</button>
      </div>
      {signIn.isError && <Note tone="red">{signIn.error.message}</Note>}
      <SubmitButton busy={signIn.isPending}>Đăng nhập</SubmitButton>
      {children}
    </form>
  )
}

function RegisterForm({ canSendEmail }: { canSendEmail: boolean | undefined }) {
  const register = useRegister()
  return (
    <form
      className="login-form"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        register.mutate({ displayName: text(form, 'displayName') ?? '', email: text(form, 'email') ?? '', password: password(form), rememberMe: false })
      }}
    >
      <Heading title="Tạo tài khoản" note="Mất chưa tới một phút." />
      <Field label="Tên của bạn"><input name="displayName" autoComplete="name" maxLength={100} required /></Field>
      <Field label="Email"><input name="email" type="email" autoComplete="username" placeholder="ten@gmail.com" maxLength={256} required /></Field>
      <Field label="Mật khẩu" hint={`Ít nhất 10 ký tự, có cả chữ thường và chữ số.${canSendEmail === false ? ' Web chưa đặt lại được mật khẩu khi quên, nên bạn nhớ lưu lại.' : ''}`}>
        <PasswordInput name="password" autoComplete="new-password" minLength={10} />
      </Field>
      {register.isError && <Note tone="red">{register.error.message}</Note>}
      <SubmitButton busy={register.isPending}>Tạo tài khoản</SubmitButton>
    </form>
  )
}
