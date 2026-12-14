import { useDemoMode, useSignIn } from '../../api/hooks'
import { Field, Note, SubmitButton, text } from '../../components/ui'

export function LoginPage() {
  const signIn = useSignIn()
  const demo = useDemoMode()
  return (
    <main className="login">
      <div>
        <div>
          <h1>DungHub</h1>
          <p>Lộ trình học, xin việc, lịch học và chi tiêu ở một chỗ.</p>
        </div>
        <form
          className="card"
          onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            signIn.mutate(demo ? 'demo' : { email: text(form, 'email') ?? '', password: (form.get('password') as string | null) ?? '' })
          }}
        >
          {demo ? (
            <p>Đây là bản demo chỉ có dữ liệu giả. Bạn có thể sửa thoải mái, dữ liệu được đặt lại mỗi đêm.</p>
          ) : (
            <>
              <Field label="Email"><input name="email" type="email" autoComplete="username" required /></Field>
              <Field label="Mật khẩu"><input name="password" type="password" autoComplete="current-password" required /></Field>
            </>
          )}
          {signIn.isError && <Note tone="red">{signIn.error.message}</Note>}
          <SubmitButton busy={signIn.isPending}>{demo ? 'Vào xem bản demo' : 'Đăng nhập'}</SubmitButton>
        </form>
      </div>
    </main>
  )
}
