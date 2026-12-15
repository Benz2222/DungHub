import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { forgetCsrfToken } from '../../api/client'
import { createQueryClient } from '../../api/hooks'
import type { Category, ExpenseDraft } from '../../api/types'
import { QuickEntry } from './QuickEntry'

const categories: Category[] = [
  { id: 'c1', name: 'Ăn uống', color: 'orange', icon: 'food' },
  { id: 'c2', name: 'Giải trí', color: 'purple', icon: 'game' },
]
const draft: ExpenseDraft = { title: 'Cơm tấm', amount: 35_000, categoryId: 'c1', spentOn: '2026-12-14', source: 'QuickEntry' }

beforeAll(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})
afterEach(() => {
  cleanup()
  forgetCsrfToken()
})

function setup() {
  const saved: unknown[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = input as string
    if (url === '/api/wallet/expenses') saved.push(JSON.parse(init?.body as string))
    const body = url.endsWith('/csrf') ? { token: 't' } : url.endsWith('/me') ? { displayName: 'A', email: 'a', aiProvider: 'None' } : draft
    return Promise.resolve(new Response(JSON.stringify(body)))
  })
  render(<QueryClientProvider client={createQueryClient()}><QuickEntry categories={categories} /></QueryClientProvider>)
  return { saved, user: userEvent.setup() }
}

test('a quick note is saved only after the user confirms the draft', async () => {
  const { saved, user } = setup()
  await user.type(screen.getByLabelText(/Mua gì/), 'cơm tấm 35k{Enter}')
  const amount = await screen.findByLabelText(/Số tiền/)
  expect((amount as HTMLInputElement).value).toBe('35000')
  expect(saved).toEqual([])

  await user.clear(amount)
  await user.type(amount, '40000')
  await user.click(screen.getByRole('button', { name: 'Lưu' }))
  await waitFor(() => expect(saved).toEqual([{ ...draft, amount: 40_000 }]))
  await waitFor(() => expect(screen.queryByText('Xem lại rồi lưu')).toBeNull())
})

test('cancelling the draft saves nothing', async () => {
  const { saved, user } = setup()
  await user.type(screen.getByLabelText(/Mua gì/), 'cơm tấm 35k{Enter}')
  await screen.findByLabelText(/Số tiền/)
  await user.click(screen.getByRole('button', { name: 'Hủy' }))
  expect(saved).toEqual([])
})

/** An unknown item with AI on. Returns the function that makes AI answer. */
async function openUnknown() {
  let answer: (categoryId: string | null) => void = () => undefined
  const guess = new Promise<Response>((resolve) => { answer = (categoryId) => resolve(new Response(JSON.stringify({ categoryId }))) })
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = input as string
    if (url.endsWith('/drafts/category')) return guess
    const body = url.endsWith('/csrf') ? { token: 't' } : url.endsWith('/me') ? { displayName: 'A', email: 'a', aiProvider: 'Gemini' } : { ...draft, title: 'Bowling', categoryId: null }
    return Promise.resolve(new Response(JSON.stringify(body)))
  })
  render(<QueryClientProvider client={createQueryClient()}><QuickEntry categories={categories} /></QueryClientProvider>)
  const user = userEvent.setup()
  await screen.findByText('Chụp hóa đơn')
  await user.type(screen.getByLabelText(/Mua gì/), 'bowling 35k{Enter}')
  const select = await screen.findByLabelText<HTMLSelectElement>(/Nhóm/)
  return { answer, select, user }
}

test('the draft opens before AI knows the category, which is filled in later', async () => {
  const { answer, select } = await openUnknown()
  expect(select.value).toBe('')
  expect(screen.getByText(/AI đang đoán nhóm/)).toBeTruthy()
  answer('c2')
  await waitFor(() => expect(select.value).toBe('c2'))
  expect(screen.queryByText(/AI đang đoán nhóm/)).toBeNull()
})

test('a late AI answer does not replace the category the user picked', async () => {
  const { answer, select, user } = await openUnknown()
  await user.selectOptions(select, 'c1')
  answer('c2')
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(select.value).toBe('c1')
})
