import type { ReactNode } from 'react'
import { useSignIn } from '../../api/hooks'
import { react } from '../../components/beach/mood'
import { Field, Note, SubmitButton, text } from '../../components/ui'
import { Heading, password, PasswordInput } from './PasswordInput'

/** A wrong password makes the animals shake their heads; a right one makes them jump for joy. */
export function SignInForm({ changed, onForgot, children }: { changed: boolean; onForgot: () => void; children: ReactNode }) {
  const signIn = useSignIn()
  return (
    <form
      className="login-form"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        signIn.mutate(
          { email: text(form, 'email') ?? '', password: password(form), rememberMe: form.has('remember') },
          { onSuccess: () => react('cheer'), onError: () => react('shake') },
        )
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
