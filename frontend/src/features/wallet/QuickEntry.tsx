import { IconCamera } from '@tabler/icons-react'
import { useState, type ChangeEvent } from 'react'
import { api } from '../../api/client'
import { useSession, useWrite } from '../../api/hooks'
import type { Category, ExpenseDraft } from '../../api/types'
import { Field, Note, SubmitButton, text } from '../../components/ui'
import { ExpenseDialog } from './ExpenseDialog'

/** "cơm tấm 35k" or a receipt photo becomes a draft. It is saved only after the user confirms it in the dialog. */
export function QuickEntry({ categories }: { categories: Category[] }) {
  const provider = useSession().data?.aiProvider
  const [draft, setDraft] = useState<(ExpenseDraft & { guess: Promise<string | null> | undefined }) | null>(null)
  const [value, setValue] = useState('')
  const parse = useWrite((entry: string) => api.post<ExpenseDraft>('/api/wallet/drafts/text', { text: entry }))
  const scan = useWrite((image: File) => {
    const body = new FormData()
    body.append('image', image)
    return api.post<ExpenseDraft>('/api/wallet/drafts/receipt', body)
  })

  /** Shows the draft right away. When the category is unknown, AI looks for it while the user checks the rest. */
  function open(read: ExpenseDraft) {
    const ask = read.categoryId === null && provider !== undefined && provider !== 'None'
    const guess = ask
      ? api.post<{ categoryId: string | null }>('/api/wallet/drafts/category', { title: read.title }).then((g) => g.categoryId, () => null)
      : undefined
    setDraft({ ...read, guess })
  }

  function pickImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) scan.mutate(file, { onSuccess: open })
  }

  return (
    <section className="card quick">
      <h2>Ghi nhanh</h2>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const entry = text(new FormData(e.currentTarget), 'entry')
          if (entry) parse.mutate(entry, { onSuccess: open })
        }}
      >
        <Field label="Mua gì, hết bao nhiêu" hint="Hiểu được 35k, 35.000, 1tr2. Bạn xem lại trước khi lưu.">
          <input name="entry" value={value} onChange={(e) => setValue(e.target.value)} maxLength={200} placeholder="cơm tấm 35k" autoComplete="off" required />
        </Field>
        {(parse.error ?? scan.error) && <Note tone="red">{(parse.error ?? scan.error)?.message}</Note>}
        <div className="row wrap">
          <SubmitButton busy={parse.isPending}>Đọc khoản chi</SubmitButton>
          {provider !== 'None' && (
            <label className="btn">
              <IconCamera size={18} aria-hidden />{scan.isPending ? 'Đang đọc ảnh' : 'Chụp hóa đơn'}
              <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={scan.isPending} onChange={pickImage} />
            </label>
          )}
        </div>
      </form>
      {draft && (
        <ExpenseDialog
          title="Xem lại rồi lưu"
          initial={draft}
          guess={draft.guess}
          categories={categories}
          onSaved={() => setValue('')}
          onClose={() => setDraft(null)}
        />
      )}
    </section>
  )
}
