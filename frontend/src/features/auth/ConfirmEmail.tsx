import { useMutation } from '@tanstack/react-query'
import { api } from '../../api/client'
import { useConfirmEmail } from '../../api/hooks'
import { Note, SubmitButton, text } from '../../components/ui'
import { CodeField } from './ForgotPassword'

/** The app works without this; only email reminders wait for it. */
export function ConfirmEmail({ email }: { email: string }) {
  const confirm = useConfirmEmail()
  const resend = useMutation({ mutationFn: () => api.post('/api/auth/me/email/code') })
  const error = confirm.error ?? resend.error
  return (
    <section className="card">
      <h2>Xác minh email</h2>
      <p>Nhập mã đã gửi tới <span className="strong">{email}</span> để nhận nhắc lịch qua email và lấy lại được mật khẩu khi quên.</p>
      <form
        className="confirm"
        onSubmit={(event) => {
          event.preventDefault()
          confirm.mutate(text(new FormData(event.currentTarget), 'code') ?? '')
        }}
      >
        <CodeField />
        <SubmitButton busy={confirm.isPending}>Xác minh</SubmitButton>
        <button type="button" className="btn" disabled={resend.isPending} onClick={() => resend.mutate()}>Gửi lại mã</button>
      </form>
      {error ? <Note tone="red">{error.message}</Note> : resend.isSuccess && <Note tone="green">Đã gửi mã mới. Không thấy thì xem cả mục thư rác.</Note>}
    </section>
  )
}
