import { useState, type ReactNode } from 'react'
import { useAuthOptions, useRegister, useSignIn } from '../../api/hooks'
import { Creature } from '../../components/Creatures'
import { Bubbles, Seabed, Waves } from '../../components/Sea'
import { Field, Note, SubmitButton, text } from '../../components/ui'
import { ForgotPassword } from './ForgotPassword'

/** Passwords are sent as typed, without trimming. */
const password = (form: FormData, name = 'password') => (form.get(name) as string | null) ?? ''

export function LoginPage() {
  const [view, setView] = useState<'sign-in' | 'register' | 'forgot'>('sign-in')
  const [changed, setChanged] = useState(false)
  const canSendEmail = useAuthOptions().data?.canSendEmail
  const registering = view === 'register'
  return (
    <main className="login">
      <div className="login-sea" aria-hidden>
        <i className="hero-sun" />
        <Waves layer="back" />
        <Creature name="whale" />
        <Waves layer="front" />
        <Bubbles />
        <Creature name="turtle" />
        <Creature name="octopus" />
        <Creature name="puffer" />
        <Creature name="crab" />
        <Seabed />
      </div>
      <div className="login-title">
        <h1>DungHub</h1>
        <p>Lộ trình học, xin việc, lịch học và chi tiêu ở một chỗ.</p>
      </div>
      <div className="login-box">
        {view === 'sign-in' && (
          <SignInForm changed={changed}>
            <button type="button" className="link-btn" onClick={() => setView('forgot')}>Quên mật khẩu?</button>
          </SignInForm>
        )}
        {registering && <RegisterForm canSendEmail={canSendEmail} />}
        {view === 'forgot' && (
          <ForgotPassword
            canSendEmail={canSendEmail !== false}
            onDone={() => {
              setChanged(true)
              setView('sign-in')
            }}
          />
        )}
        <p>
          {view === 'sign-in' ? 'Chưa có tài khoản? ' : registering ? 'Đã có tài khoản? ' : 'Nhớ ra mật khẩu? '}
          <button className="link-btn" onClick={() => setView(view === 'sign-in' ? 'register' : 'sign-in')}>{view === 'sign-in' ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
        </p>
      </div>
    </main>
  )
}

function SignInForm({ changed, children }: { changed: boolean; children: ReactNode }) {
  const signIn = useSignIn()
  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        signIn.mutate({ email: text(form, 'email') ?? '', password: password(form), rememberMe: form.has('remember') })
      }}
    >
      <h2>Đăng nhập</h2>
      {changed && <Note tone="green">Đã đổi mật khẩu. Đăng nhập bằng mật khẩu mới nhé.</Note>}
      <Field label="Email"><input name="email" type="email" autoComplete="username" required /></Field>
      <Field label="Mật khẩu"><input name="password" type="password" autoComplete="current-password" required /></Field>
      <RememberMe />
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
      className="card"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        register.mutate({ displayName: text(form, 'displayName') ?? '', email: text(form, 'email') ?? '', password: password(form), rememberMe: false })
      }}
    >
      <h2>Tạo tài khoản</h2>
      <Field label="Tên của bạn"><input name="displayName" autoComplete="name" maxLength={100} required /></Field>
      <Field label="Email"><input name="email" type="email" autoComplete="username" maxLength={256} required /></Field>
      <Field label="Mật khẩu" hint={`Ít nhất 10 ký tự, có cả chữ thường và chữ số.${canSendEmail === false ? ' Web chưa đặt lại được mật khẩu khi quên, nên bạn nhớ lưu lại.' : ''}`}>
        <input name="password" type="password" autoComplete="new-password" minLength={10} maxLength={200} required />
      </Field>
      {register.isError && <Note tone="red">{register.error.message}</Note>}
      <SubmitButton busy={register.isPending}>Tạo tài khoản</SubmitButton>
    </form>
  )
}

function RememberMe() {
  return <label className="check"><input name="remember" type="checkbox" />Ghi nhớ đăng nhập trên máy này</label>
}
