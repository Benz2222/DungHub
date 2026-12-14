import { IconPencil, IconPlus } from '@tabler/icons-react'
import { useState } from 'react'
import { api } from '../../api/client'
import { useWrite } from '../../api/hooks'
import type { Category, CategoryIcon, Tone, Wallet } from '../../api/types'
import { Field, FormDialog, Modal, text } from '../../components/ui'
import { monthName } from '../../lib/format'
import { CategoryBadge } from './CategoryBadge'

const colors: [Tone, string][] = [['orange', 'Cam'], ['purple', 'Tím'], ['green', 'Xanh lá'], ['yellow', 'Vàng'], ['blue', 'Xanh dương'], ['red', 'Đỏ']]
const icons: [CategoryIcon, string][] = [['food', 'Đồ ăn'], ['home', 'Nhà'], ['bus', 'Xe'], ['book', 'Sách'], ['game', 'Trò chơi'], ['other', 'Hộp']]

export function BudgetDialog({ wallet, onClose }: { wallet: Wallet; onClose: () => void }) {
  const save = useWrite(async (changes: { categoryId: string | null; amount: number | null }[]) => {
    for (const change of changes) await api.put('/api/wallet/budgets', { ...change, month: wallet.month })
  })
  const rows = [
    { id: null, name: 'Cả tháng', budget: wallet.total.budget },
    ...wallet.categories.map((c) => ({ id: c.id, name: c.name, budget: wallet.byCategory.find((s) => s.categoryId === c.id)?.budget ?? null })),
  ]
  return (
    <FormDialog
      title={`Ngân sách ${monthName(wallet.month).toLowerCase()}`}
      onClose={onClose}
      onSubmit={(f) => save.mutateAsync(rows
        .map((r) => ({ categoryId: r.id, amount: Number(text(f, r.id ?? 'total')) || null, old: r.budget }))
        .filter((r) => r.amount !== r.old)
        .map(({ categoryId, amount }) => ({ categoryId, amount })))}
    >
      <p className="muted">Tính bằng đồng. Để trống nếu không đặt. App cảnh báo khi dùng 80% và 100%.</p>
      {rows.map((r) => (
        <Field key={r.id ?? 'total'} label={r.name}>
          <input name={r.id ?? 'total'} type="number" inputMode="numeric" min={1} max={100_000_000_000} step={1} defaultValue={r.budget ?? ''} />
        </Field>
      ))}
    </FormDialog>
  )
}

export function CategoriesDialog({ categories, onClose }: { categories: Category[]; onClose: () => void }) {
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  if (editing) return <CategoryDialog category={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />
  return (
    <Modal title="Nhóm chi tiêu" onClose={onClose}>
      <ul className="list">
        {categories.map((c) => (
          <li key={c.id}>
            <CategoryBadge category={c} />
            <span className="grow">{c.name}</span>
            <button className="icon-btn" aria-label={`Sửa nhóm ${c.name}`} onClick={() => setEditing(c)}><IconPencil size={18} aria-hidden /></button>
          </li>
        ))}
      </ul>
      <div className="dialog-foot">
        <button className="btn" onClick={() => setEditing('new')}><IconPlus size={18} aria-hidden />Thêm nhóm</button>
        <button className="btn primary" onClick={onClose}>Xong</button>
      </div>
    </Modal>
  )
}

function CategoryDialog({ category, onClose }: { category: Category | undefined; onClose: () => void }) {
  const save = useWrite((body: object) => (category ? api.put(`/api/wallet/categories/${category.id}`, body) : api.post('/api/wallet/categories', body)))
  const remove = useWrite((id: string) => api.delete(`/api/wallet/categories/${id}`))
  return (
    <FormDialog
      title={category ? 'Sửa nhóm' : 'Thêm nhóm'}
      onClose={onClose}
      onSubmit={(f) => save.mutateAsync({ name: text(f, 'name'), color: text(f, 'color'), icon: text(f, 'icon') })}
      onDelete={category && (() => remove.mutateAsync(category.id))}
    >
      <Field label="Tên nhóm"><input name="name" defaultValue={category?.name} maxLength={60} required /></Field>
      <div className="field-row">
        <Field label="Màu"><select name="color" defaultValue={category?.color ?? 'blue'}>{colors.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label="Biểu tượng"><select name="icon" defaultValue={category?.icon ?? 'other'}>{icons.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      </div>
    </FormDialog>
  )
}
