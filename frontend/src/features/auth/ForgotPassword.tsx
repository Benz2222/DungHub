import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../../api/client'
import { Field, Note, SubmitButton, text } from '../../components/ui'
import { PasswordInput } from './PasswordInput'

const raw = (form: FormData, name: string) => (form.get(name) as string | null) ?? ''

/** Two steps: ask for a code by email, then use it to set a new password. */
export function ForgotPassword({ canSendEmail, onDone }: { canSendEmail: boolean; onDone: () => void }) {
  const [email, setEmail] = useState<string | null>(null)
  const ask = useMutation({ mutationFn: (address: string) => api.post('/api/auth/password/forgot', { email: address }) })
  const reset = useMutation({ mutationFn: (body: { email: string; code: string; newPassword: string }) => api.post('/api/auth/password/reset', body) })

  if (!canSendEmail) {
    return (
      <div className="login-form">
        <div className="login-heading"><h2>Quên mật khẩu</h2><p>Lấy lại mật khẩu bằng mã gửi qua email.</p></div>
        <Note tone="yellow">Web này chưa bật gửi email nên chưa đặt lại mật khẩu được.</Note>
      </div>
    )
  }

  if (email === null) {
    return (
      <form
        key="ask"
        className="login-form"
        onSubmit={(event) => {
          event.preventDefault()
          const address = text(new FormData(event.currentTarget), 'email') ?? ''
          ask.mutate(address, { onSuccess: () => setEmail(address) })
        }}
      >
        <div className="login-heading"><h2>Quên mật khẩu</h2><p>Nhập email, mình gửi mã đặt lại mật khẩu.</p></div>
        <Field label="Email"><input name="email" type="email" autoComplete="username" maxLength={256} required /></Field>
        {ask.isError && <Note tone="red">{ask.error.message}</Note>}
        <SubmitButton busy={ask.isPending}>Gửi mã</SubmitButton>
      </form>
    )
  }

  return (
    <form
      key="reset"
      className="login-form"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        reset.mutate({ email, code: raw(form, 'code'), newPassword: raw(form, 'next') }, { onSuccess: onDone })
      }}
    >
      <div className="login-heading">
        <h2>Đặt mật khẩu mới</h2>
        <p>Nếu {email} có tài khoản, mã 6 số đã được gửi tới đó. Không thấy thì xem cả mục thư rác.</p>
      </div>
      <CodeField />
      <Field label="Mật khẩu mới" hint="Ít nhất 10 ký tự, có cả chữ thường và chữ số.">
        <PasswordInput name="next" autoComplete="new-password" minLength={10} />
      </Field>
      {reset.isError && <Note tone="red">{reset.error.message}</Note>}
      <SubmitButton busy={reset.isPending}>Đổi mật khẩu</SubmitButton>
      <p className="login-foot"><button type="button" className="link-btn" onClick={() => setEmail(null)}>Lấy mã mới</button></p>
    </form>
  )
}

export function CodeField() {
  return <Field label="Mã 6 số"><input name="code" className="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} title="6 chữ số trong email" required /></Field>
}
