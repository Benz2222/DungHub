import { useState } from 'react'
import { useRegister, useSignIn } from '../../api/hooks'
import { Field, Note, SubmitButton, text } from '../../components/ui'

/** Passwords are sent as typed, without trimming. */
const password = (form: FormData, name = 'password') => (form.get(name) as string | null) ?? ''

export function LoginPage() {
  const [registering, setRegistering] = useState(false)
  return (
    <main className="login">
      <div>
        <div>
          <h1>DungHub</h1>
          <p>Lộ trình học, xin việc, lịch học và chi tiêu ở một chỗ.</p>
        </div>
        {registering ? <RegisterForm /> : <SignInForm />}
        <p>
          {registering ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
          <button className="link-btn" onClick={() => setRegistering(!registering)}>{registering ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
        </p>
      </div>
    </main>
  )
}

function SignInForm() {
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
      <Field label="Email"><input name="email" type="email" autoComplete="username" required /></Field>
      <Field label="Mật khẩu"><input name="password" type="password" autoComplete="current-password" required /></Field>
      <RememberMe />
      {signIn.isError && <Note tone="red">{signIn.error.message}</Note>}
      <SubmitButton busy={signIn.isPending}>Đăng nhập</SubmitButton>
    </form>
  )
}

function RegisterForm() {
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
      <Field label="Mật khẩu" hint="Ít nhất 10 ký tự, có cả chữ thường và chữ số. App chưa có chức năng quên mật khẩu, nên bạn nhớ lưu lại.">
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
