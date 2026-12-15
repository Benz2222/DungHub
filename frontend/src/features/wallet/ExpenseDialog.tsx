import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { useWrite } from '../../api/hooks'
import type { Category, Expense, ExpenseDraft, ExpenseInput } from '../../api/types'
import { Field, FormDialog, text } from '../../components/ui'

interface Props {
  title: string
  initial: ExpenseDraft | Expense
  categories: Category[]
  /** A category still being looked up. It is filled in only if the user has not picked one by then. */
  guess?: Promise<string | null> | undefined
  onSaved?: () => void
  onClose: () => void
}

export function ExpenseDialog({ title, initial, categories, guess, onSaved, onClose }: Props) {
  const [categoryId, setCategoryId] = useState(initial.categoryId ?? '')
  const [guessing, setGuessing] = useState(guess !== undefined)
  useEffect(() => {
    let open = true
    void guess?.then((found) => {
      if (!open) return
      setCategoryId((picked) => picked || (found ?? ''))
      setGuessing(false)
    })
    return () => { open = false }
  }, [guess])

  const id = 'id' in initial ? initial.id : null
  const save = useWrite((body: ExpenseInput) => (id ? api.put(`/api/wallet/expenses/${id}`, body) : api.post('/api/wallet/expenses', body)))
  const remove = useWrite((expenseId: string) => api.delete(`/api/wallet/expenses/${expenseId}`))
  return (
    <FormDialog
      title={title}
      onClose={onClose}
      onSubmit={async (f) => {
        await save.mutateAsync({
          title: text(f, 'title') ?? '',
          amount: Number(text(f, 'amount')),
          categoryId: text(f, 'categoryId') ?? '',
          spentOn: text(f, 'spentOn') ?? '',
          source: initial.source,
        })
        onSaved?.()
      }}
      onDelete={id ? () => remove.mutateAsync(id) : undefined}
    >
      <Field label="Khoản chi"><input name="title" defaultValue={initial.title} maxLength={200} required /></Field>
      <div className="field-row">
        <Field label="Số tiền (đồng)"><input name="amount" type="number" inputMode="numeric" min={1} max={100_000_000_000} step={1} defaultValue={initial.amount || ''} required /></Field>
        <Field label="Ngày"><input name="spentOn" type="date" defaultValue={initial.spentOn} required /></Field>
      </div>
      <Field label="Nhóm" hint={guessing && !categoryId ? 'AI đang đoán nhóm. Bạn cũng có thể tự chọn luôn.' : undefined}>
        <select name="categoryId" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
          <option value="" disabled>Chọn nhóm</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
    </FormDialog>
  )
}
