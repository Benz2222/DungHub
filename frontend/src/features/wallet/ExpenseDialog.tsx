import { api } from '../../api/client'
import { useWrite } from '../../api/hooks'
import type { Category, Expense, ExpenseDraft, ExpenseInput } from '../../api/types'
import { Field, FormDialog, Note, text } from '../../components/ui'

interface Props {
  title: string
  initial: ExpenseDraft | Expense
  categories: Category[]
  note?: string | undefined
  onSaved?: () => void
  onClose: () => void
}

export function ExpenseDialog({ title, initial, categories, note, onSaved, onClose }: Props) {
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
      {note && <Note tone="blue">{note}</Note>}
      <Field label="Khoản chi"><input name="title" defaultValue={initial.title} maxLength={200} required /></Field>
      <div className="field-row">
        <Field label="Số tiền (đồng)"><input name="amount" type="number" inputMode="numeric" min={1} max={100_000_000_000} step={1} defaultValue={initial.amount || ''} required /></Field>
        <Field label="Ngày"><input name="spentOn" type="date" defaultValue={initial.spentOn} required /></Field>
      </div>
      <Field label="Nhóm">
        <select name="categoryId" defaultValue={initial.categoryId ?? ''} required>
          <option value="" disabled>Chọn nhóm</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
    </FormDialog>
  )
}
