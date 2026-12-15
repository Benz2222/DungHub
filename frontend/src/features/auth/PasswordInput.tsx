import { useState } from 'react'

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

/** Passwords are sent as typed, without trimming. */
export const password = (form: FormData, name = 'password') => (form.get(name) as string | null) ?? ''

export function Heading({ title, note }: { title: string; note: string }) {
  return (
    <div className="login-heading">
      <h2>{title}</h2>
      <p>{note}</p>
    </div>
  )
}
