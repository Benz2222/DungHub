import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { forgetCsrfToken } from '../../api/client'
import { createQueryClient } from '../../api/hooks'
import type { Roadmap } from '../../api/types'
import { RoadmapPage } from './RoadmapPage'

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

function open(roadmap: Roadmap) {
  const sent: { method: string; url: string; body: unknown }[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = input as string
    if (url.endsWith('/csrf')) return Promise.resolve(new Response(JSON.stringify({ token: 't' })))
    if (init?.method && init.method !== 'GET') {
      sent.push({ method: init.method, url, body: typeof init.body === 'string' ? JSON.parse(init.body) : null })
      return Promise.resolve(new Response('{}'))
    }
    return Promise.resolve(new Response(JSON.stringify(roadmap)))
  })
  render(<QueryClientProvider client={createQueryClient()}><MemoryRouter><RoadmapPage /></MemoryRouter></QueryClientProvider>)
  return { sent, user: userEvent.setup() }
}

test('a new account sees an empty roadmap and creates its first phase', async () => {
  const { sent, user } = open({ phases: [], certificates: [] })
  expect(await screen.findByText('Chưa có giai đoạn nào')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Tạo giai đoạn đầu tiên' }))
  await user.type(screen.getByLabelText(/Tên giai đoạn/), 'Tuần 1: SQL')
  await user.clear(screen.getByLabelText('Bắt đầu'))
  await user.type(screen.getByLabelText('Bắt đầu'), '2026-12-15')
  await user.clear(screen.getByLabelText('Kết thúc'))
  await user.type(screen.getByLabelText('Kết thúc'), '2026-12-28')
  await user.click(screen.getByRole('button', { name: 'Lưu' }))
  expect(sent).toEqual([{ method: 'POST', url: '/api/roadmap/phases', body: { title: 'Tuần 1: SQL', startDate: '2026-12-15', endDate: '2026-12-28', isParallel: false } }])
})

test('a phase can be renamed or deleted from its card', async () => {
  const phase = { id: 'p1', title: 'Tuần 1: SQL', startDate: '2026-12-15', endDate: '2026-12-28', isParallel: false, isCurrent: true, completedCount: 0, totalCount: 0, percent: 0, tasks: [] }
  const { sent, user } = open({ phases: [phase], certificates: [] })
  await user.click(await screen.findByRole('button', { name: 'Sửa giai đoạn' }))
  await user.click(screen.getByRole('button', { name: 'Xóa' }))
  await user.click(screen.getByRole('button', { name: 'Bấm lần nữa để xóa' }))
  expect(sent).toEqual([{ method: 'DELETE', url: '/api/roadmap/phases/p1', body: null }])
})
