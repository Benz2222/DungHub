import { useState, type Ref } from 'react'
import { IconX } from '@tabler/icons-react'
import { useAuthOptions } from '../../api/hooks'
import { ForgotPassword } from './ForgotPassword'
import { RegisterForm } from './RegisterForm'
import { SignInForm } from './SignInForm'

export type View = 'sign-in' | 'register' | 'forgot'

const titles: Record<View, string> = { 'sign-in': 'Đăng nhập', register: 'Tạo tài khoản', forgot: 'Quên mật khẩu' }

/** The white card over the beach: sign-in, register or forgotten password. Not modal: the beach stays usable. */
export function AuthCard({ id, ref, view, onView, onClose }: { id: string; ref: Ref<HTMLElement>; view: View; onView: (view: View) => void; onClose: () => void }) {
  const [changed, setChanged] = useState(false)
  const canSendEmail = useAuthOptions().data?.canSendEmail
  const back = (lead: string) => (
    <p className="login-foot">{lead}<button type="button" className="link-btn" onClick={() => onView('sign-in')}>Đăng nhập</button></p>
  )
  return (
    <section className="card login-card" id={id} ref={ref} role="dialog" aria-label={titles[view]}>
      <button type="button" className="login-close" aria-label="Đóng" onClick={onClose}><IconX size={22} aria-hidden /></button>
      {view === 'sign-in' && (
        <SignInForm changed={changed} onForgot={() => onView('forgot')}>
          <p className="login-foot">Chưa có tài khoản? <button type="button" className="link-btn" onClick={() => onView('register')}>Tạo tài khoản</button></p>
        </SignInForm>
      )}
      {view === 'register' && <><RegisterForm canSendEmail={canSendEmail} />{back('Đã có tài khoản? ')}</>}
      {view === 'forgot' && (
        <>
          <ForgotPassword
            canSendEmail={canSendEmail !== false}
            onDone={() => {
              setChanged(true)
              onView('sign-in')
            }}
          />
          {back('Nhớ ra mật khẩu? ')}
        </>
      )}
    </section>
  )
}
