import { useState } from 'react'
import { api } from '../../api/client'
import { useDeleteAccount, useSaveProfile, useWrite } from '../../api/hooks'
import type { SessionUser } from '../../api/types'
import { Field, FormDialog, text } from '../../components/ui'

type View = 'profile' | 'password' | 'delete'

const raw = (form: FormData, name: string) => (form.get(name) as string | null) ?? ''

export function AccountDialog({ user, onClose }: { user: SessionUser; onClose: () => void }) {
  const [view, setView] = useState<View>('profile')
  const profile = useSaveProfile()
  const password = useWrite((body: { currentPassword: string; newPassword: string }) => api.post('/api/auth/me/password', body))
  const remove = useDeleteAccount()

  if (view === 'password') {
    return (
      <FormDialog
        key={view}
        title="Đổi mật khẩu"
        onClose={onClose}
        onSubmit={(f) => password.mutateAsync({ currentPassword: raw(f, 'current'), newPassword: raw(f, 'next') })}
      >
        <Field label="Mật khẩu hiện tại"><input name="current" type="password" autoComplete="current-password" required /></Field>
        <Field label="Mật khẩu mới" hint="Ít nhất 10 ký tự, có cả chữ thường và chữ số.">
          <input name="next" type="password" autoComplete="new-password" minLength={10} maxLength={200} required />
        </Field>
      </FormDialog>
    )
  }

  if (view === 'delete') {
    return (
      <FormDialog key={view} title="Xóa tài khoản" submitLabel="Xóa vĩnh viễn" onClose={onClose} onSubmit={(f) => remove.mutateAsync(raw(f, 'password'))}>
        <p>Lộ trình, đơn xin việc, CV, lịch và chi tiêu của bạn sẽ bị xóa hết và không lấy lại được.</p>
        <Field label="Nhập mật khẩu để xác nhận"><input name="password" type="password" autoComplete="current-password" required /></Field>
      </FormDialog>
    )
  }

  return (
    <FormDialog
      key={view}
      title="Tài khoản"
      onClose={onClose}
      onSubmit={(f) => profile.mutateAsync({ displayName: text(f, 'displayName') ?? '', gitHubUsername: text(f, 'github') })}
    >
      <p className="muted">{user.email}</p>
      <Field label="Tên của bạn"><input name="displayName" defaultValue={user.displayName} maxLength={100} required /></Field>
      <Field label="Tên GitHub" hint="Có tên GitHub thì trang Hôm nay hiện ô Luyện code: đếm commit và tick LeetCode mỗi ngày. Chỉ tính repo công khai. Để trống nếu không dùng.">
        <input name="github" defaultValue={user.gitHubUsername ?? ''} maxLength={39} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </Field>
      <div className="row wrap">
        <button type="button" className="btn" onClick={() => setView('password')}>Đổi mật khẩu</button>
        <button type="button" className="btn danger" onClick={() => setView('delete')}>Xóa tài khoản</button>
      </div>
    </FormDialog>
  )
}
