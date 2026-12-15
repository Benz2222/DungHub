import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { forgetCsrfToken } from '../../api/client'
import { createQueryClient } from '../../api/hooks'
import { App } from '../../App'
import { signInHash } from './LoginPage'

// The music is tested on its own; here YouTube never answers.
vi.mock('../music/youtube', async importOriginal => ({ ...await importOriginal<typeof import('../music/youtube')>(), loadYouTubeApi: () => new Promise(() => undefined) }))

afterEach(() => {
  cleanup()
  localStorage.clear()
  forgetCsrfToken()
  window.history.replaceState(null, '', '/')
})

/** A visitor who is not signed in. */
function openBeach() {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = input as string
    if (url.endsWith('/csrf')) return Promise.resolve(new Response(JSON.stringify({ token: 't' })))
    if (url.endsWith('/options')) return Promise.resolve(new Response(JSON.stringify({ canSendEmail: true })))
    return Promise.resolve(new Response('{}', { status: 401 }))
  })
  render(<QueryClientProvider client={createQueryClient()}><MemoryRouter><App /></MemoryRouter></QueryClientProvider>)
  return userEvent.setup()
}

/** The closed top bar button; the card has no button that reports aria-expanded. */
const topButton = (name: 'Đăng nhập' | 'Đăng ký') => screen.findByRole('button', { name, expanded: false })

test('the page opens on the beach alone, without the card', async () => {
  openBeach()
  expect(await topButton('Đăng nhập')).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.queryByRole('textbox')).toBeNull()
})

test('"Đăng nhập" opens the card and puts the cursor in the first box', async () => {
  const user = openBeach()
  const button = await topButton('Đăng nhập')
  await user.click(button)
  expect(screen.getByRole('dialog', { name: 'Đăng nhập' })).toBeTruthy()
  expect(button.getAttribute('aria-expanded')).toBe('true')
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Tài khoản')))
})

test('Esc closes the card and gives the focus back to the button', async () => {
  const user = openBeach()
  const button = await topButton('Đăng ký')
  await user.click(button)
  expect(screen.getByRole('dialog', { name: 'Tạo tài khoản' })).toBeTruthy()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(button)
})

test('the × button closes the card', async () => {
  const user = openBeach()
  const button = await topButton('Đăng nhập')
  await user.click(button)
  await user.click(screen.getByRole('button', { name: 'Đóng' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(button)
})

test('a click on the beach outside the card closes it, a click inside does not', async () => {
  const user = openBeach()
  await user.click(await topButton('Đăng nhập'))
  await user.click(screen.getByLabelText('Tài khoản'))
  expect(screen.getByRole('dialog')).toBeTruthy()
  await user.click(document.querySelector('.login-main') as HTMLElement)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('pressing the lit button again closes the card', async () => {
  const user = openBeach()
  const button = await topButton('Đăng nhập')
  await user.click(button)
  await user.click(button)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(button.getAttribute('aria-expanded')).toBe('false')
})

test('the other top button switches the form while the card is open', async () => {
  const user = openBeach()
  await user.click(await topButton('Đăng nhập'))
  await user.click(await topButton('Đăng ký'))
  expect(screen.getByRole('dialog', { name: 'Tạo tài khoản' })).toBeTruthy()
  expect(screen.getByLabelText('Tên của bạn')).toBeTruthy()
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Tên của bạn')))
  await user.click(screen.getByRole('button', { name: 'Đăng nhập', expanded: false }))
  expect(screen.getByRole('dialog', { name: 'Đăng nhập' })).toBeTruthy()
})

test('the links inside the card move between the forms', async () => {
  const user = openBeach()
  await user.click(await topButton('Đăng nhập'))
  await user.click(screen.getByRole('button', { name: 'Quên mật khẩu?' }))
  expect(screen.getByRole('dialog', { name: 'Quên mật khẩu' })).toBeTruthy()
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đăng nhập' }))
  expect(screen.getByRole('dialog', { name: 'Đăng nhập' })).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }))
  expect(screen.getByRole('dialog', { name: 'Tạo tài khoản' })).toBeTruthy()
})

test('a link ending in #dang-nhap opens the sign-in card at once', async () => {
  window.history.replaceState(null, '', `/${signInHash}`)
  openBeach()
  expect(await screen.findByRole('dialog', { name: 'Đăng nhập' })).toBeTruthy()
})

test('the sea switches between day and night and remembers it', async () => {
  document.documentElement.dataset.theme = 'dark'
  const user = openBeach()
  await user.click(await screen.findByRole('button', { name: 'Đổi sang biển ban ngày' }))
  expect(document.documentElement.dataset.theme).toBe('light')
  expect(localStorage.getItem('theme')).toBe('light')
  await user.click(screen.getByRole('button', { name: 'Đổi sang biển ban đêm' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('theme')).toBe('dark')
})

