import { IconChevronLeft, IconChevronRight, IconPencil, IconPlus } from '@tabler/icons-react'
import { useState } from 'react'
import { useWallet } from '../../api/hooks'
import type { Expense, ExpenseDraft, Spending, Wallet } from '../../api/types'
import { Bar, Chip, Empty, Note, PageHead, QueryView } from '../../components/ui'
import { addMonths, money, monthName, shortMoney, today, weekdayDate } from '../../lib/format'
import { CategoryBadge } from './CategoryBadge'
import { ExpenseDialog } from './ExpenseDialog'
import { QuickEntry } from './QuickEntry'
import { BudgetDialog, CategoriesDialog } from './WalletDialogs'

export function WalletPage() {
  const [month, setMonth] = useState(today().slice(0, 7))
  const [dialog, setDialog] = useState<'budget' | 'categories' | Expense | ExpenseDraft | null>(null)
  const wallet = useWallet(month)
  const close = () => setDialog(null)
  const blank: ExpenseDraft = { title: '', amount: 0, categoryId: null, spentOn: today(), source: 'Manual' }
  return (
    <>
      <PageHead title={`Ví ${monthName(month).toLowerCase()}`}>
        <div className="row">
          <button className="icon-btn" aria-label="Tháng trước" onClick={() => setMonth(addMonths(month, -1))}><IconChevronLeft size={20} aria-hidden /></button>
          <button className="icon-btn" aria-label="Tháng sau" onClick={() => setMonth(addMonths(month, 1))}><IconChevronRight size={20} aria-hidden /></button>
        </div>
        <button className="btn" onClick={() => setDialog('categories')}>Nhóm</button>
        <button className="btn" onClick={() => setDialog('budget')}>Ngân sách</button>
        <button className="btn primary" onClick={() => setDialog(blank)}><IconPlus size={18} aria-hidden />Thêm khoản chi</button>
      </PageHead>
      <QueryView query={wallet}>
        {(data) => (
          <>
            <div className="two-col wallet">
              <div className="stack">
                <Summary wallet={data} />
                <Expenses wallet={data} onEdit={setDialog} />
              </div>
              <div className="stack">
                <QuickEntry categories={data.categories} />
                <History wallet={data} onPick={setMonth} />
              </div>
            </div>
            {dialog === 'budget' && <BudgetDialog wallet={data} onClose={close} />}
            {dialog === 'categories' && <CategoriesDialog categories={data.categories} onClose={close} />}
            {dialog !== null && typeof dialog === 'object' && (
              <ExpenseDialog title={'id' in dialog ? 'Sửa khoản chi' : 'Thêm khoản chi'} initial={dialog} categories={data.categories} onClose={close} />
            )}
          </>
        )}
      </QueryView>
    </>
  )
}

const alertTone = (s: Spending) => (s.alert === 'Over' ? 'red' : s.alert === 'Near' ? 'yellow' : 'blue')

function Summary({ wallet }: { wallet: Wallet }) {
  const { total } = wallet
  const largest = Math.max(1, ...wallet.byCategory.map((s) => s.spent))
  const shown = wallet.byCategory.filter((s) => s.spent > 0 || s.budget !== null)
  return (
    <section className="card">
      <div className="row between wrap">
        <div><h2>Đã chi</h2><span className="big num">{money(total.spent)}</span></div>
        <span className="muted num">{total.budget === null ? 'Chưa đặt ngân sách tháng' : `trên ${money(total.budget)} (${total.percent}%)`}</span>
      </div>
      {total.budget !== null && <div style={{ marginTop: 8 }}><Bar percent={total.percent ?? 0} tone={alertTone(total)} label="Phần ngân sách tháng đã dùng" /></div>}
      {total.alert !== 'None' && total.budget !== null && (
        <div style={{ marginTop: 12 }}>
          <Note tone={alertTone(total)}>
            {total.alert === 'Over' ? `Đã dùng hết ngân sách tháng, vượt ${money(total.spent - total.budget)}.` : `Sắp hết ngân sách, còn ${money(total.budget - total.spent)}.`}
          </Note>
        </div>
      )}
      {shown.length > 0 && <h3 style={{ marginTop: 18 }}>Theo nhóm</h3>}
      {shown.map((s) => {
        const category = wallet.categories.find((c) => c.id === s.categoryId)
        if (!category) return null
        return (
          <div className="spend" key={category.id}>
            <CategoryBadge category={category} />
            <div className="row between wrap">
              <span>{category.name}</span>
              <span className="row">
                {s.alert !== 'None' && <Chip tone={alertTone(s)}>{s.alert === 'Over' ? 'Hết ngân sách' : 'Sắp hết'} ({s.percent}%)</Chip>}
                <span className="num strong">{money(s.spent)}</span>
              </span>
            </div>
            <Bar percent={(s.spent / largest) * 100} tone={category.color} label={`${category.name} so với nhóm chi nhiều nhất`} />
          </div>
        )
      })}
    </section>
  )
}

/** Six months, one series. Hover or focus shows the exact amount; picking a month opens it. */
function History({ wallet, onPick }: { wallet: Wallet; onPick: (month: string) => void }) {
  const largest = Math.max(...wallet.history.map((m) => m.total))
  return (
    <section className="card">
      <h2>Tổng chi 6 tháng</h2>
      {largest === 0 ? <p className="muted">Chưa có khoản chi nào trong 6 tháng này.</p> : (
        <>
          <div className="columns">
            {wallet.history.map((m) => (
              <button key={m.month} aria-current={m.month === wallet.month ? 'true' : undefined} aria-label={`${monthName(m.month)}: ${money(m.total)}`} onClick={() => onPick(m.month)}>
                {m.month === wallet.month && <span className="small strong num">{shortMoney(m.total)}</span>}
                <i style={{ height: `${(m.total / largest) * 80}%` }} />
                <span className="tip num" aria-hidden>{money(m.total)}</span>
              </button>
            ))}
          </div>
          <div className="columns-x muted small" aria-hidden>{wallet.history.map((m) => <span key={m.month}>T{Number(m.month.slice(5))}</span>)}</div>
        </>
      )}
    </section>
  )
}

function Expenses({ wallet, onEdit }: { wallet: Wallet; onEdit: (expense: Expense) => void }) {
  if (wallet.expenses.length === 0) {
    return <Empty title="Tháng này chưa có khoản chi"><p className="muted">Gõ vào ô Ghi nhanh, ví dụ "cơm tấm 35k".</p></Empty>
  }
  return (
    <section className="card">
      <h2>Các khoản chi</h2>
      {[...new Set(wallet.expenses.map((e) => e.spentOn))].map((day) => (
        <div key={day}>
          <h3 className="muted small" style={{ paddingTop: 10 }}>{weekdayDate(day)}</h3>
          <ul className="list">
            {wallet.expenses.filter((e) => e.spentOn === day).map((e) => {
              const category = wallet.categories.find((c) => c.id === e.categoryId)
              return (
                <li key={e.id}>
                  {category && <CategoryBadge category={category} />}
                  <div className="grow">{e.title}<div className="muted small">{category?.name}</div></div>
                  <span className="num strong">{money(e.amount)}</span>
                  <button className="icon-btn" aria-label={`Sửa khoản chi ${e.title}`} onClick={() => onEdit(e)}><IconPencil size={18} aria-hidden /></button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
