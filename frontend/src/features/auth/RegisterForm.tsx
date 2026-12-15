import { useRegister } from '../../api/hooks'
import { react } from '../../components/beach/mood'
import { Field, Note, SubmitButton, text } from '../../components/ui'
import { Heading, password, PasswordInput } from './PasswordInput'

export function RegisterForm({ canSendEmail }: { canSendEmail: boolean | undefined }) {
  const register = useRegister()
  return (
    <form
      className="login-form"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        register.mutate(
          { displayName: text(form, 'displayName') ?? '', email: text(form, 'email') ?? '', password: password(form), rememberMe: false },
          { onSuccess: () => react('cheer'), onError: () => react('shake') },
        )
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
