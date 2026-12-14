import { IconAlertTriangle, IconLoader2 } from '@tabler/icons-react'
import type { UseQueryResult } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Tone } from '../api/types'

export function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className="chip" data-tone={tone}>{children}</span>
}

export function Note({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <div className="note" data-tone={tone} role={tone === 'red' ? 'alert' : undefined}>
      <IconAlertTriangle size={18} aria-hidden />
      <div>{children}</div>
    </div>
  )
}

export function Bar({ percent, tone, label }: { percent: number; tone: Tone; label: string }) {
  const value = Math.min(100, Math.max(0, percent))
  return (
    <span className="bar" data-tone={tone} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <i style={{ width: `${value}%` }} />
    </span>
  )
}

export function PageHead({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {children && <div className="row wrap">{children}</div>}
    </header>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="state">
      <p className="strong">{title}</p>
      {children}
    </div>
  )
}

/** Shows the loading or error state of a query, then its data. */
export function QueryView<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data)
  if (query.isError) {
    return (
      <div className="state" role="alert">
        <p className="strong">Không tải được dữ liệu</p>
        <p className="muted">{query.error.message}</p>
        <button className="btn" onClick={() => void query.refetch()}>Tải lại</button>
      </div>
    )
  }
  return <div className="skeleton" role="status" aria-label="Đang tải"><i /><i /><i /></div>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button className="btn primary" type="submit" disabled={busy}>
      {busy && <IconLoader2 size={18} aria-hidden />}
      {children}
    </button>
  )
}

/** Trimmed text of a form field, or null when it is empty. */
export function text(form: FormData, name: string): string | null {
  const value = form.get(name)
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose}>
      <div className="dialog-body">
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}

interface FormDialogProps {
  title: string
  submitLabel?: string
  onClose: () => void
  onSubmit: (form: FormData) => Promise<unknown>
  /** Adds a delete button that asks once more before it runs. */
  onDelete?: () => Promise<unknown>
  children: ReactNode
}

/** A modal form. Stays open and shows the message when saving fails, so nothing typed is lost. */
export function FormDialog({ title, submitLabel = 'Lưu', onClose, onSubmit, onDelete, children }: FormDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      ref.current?.close()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi ngoài dự kiến.')
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(() => onSubmit(form))
  }

  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 id={titleId}>{title}</h2>
        {children}
        {error && <Note tone="red">{error}</Note>}
        <div className="dialog-foot">
          {onDelete && (
            <button type="button" className="btn danger" disabled={busy} onClick={() => (confirming ? void run(onDelete) : setConfirming(true))}>
              {confirming ? 'Bấm lần nữa để xóa' : 'Xóa'}
            </button>
          )}
          <button type="button" className="btn" onClick={() => ref.current?.close()}>Hủy</button>
          <SubmitButton busy={busy}>{submitLabel}</SubmitButton>
        </div>
      </form>
    </dialog>
  )
}
