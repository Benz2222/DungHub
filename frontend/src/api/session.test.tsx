import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../App'
import { forgetCsrfToken } from './client'
import { createQueryClient } from './hooks'

const user = { displayName: 'A', email: 'a@test.example', gitHubUsername: null, aiProvider: 'None' }

afterEach(() => {
  cleanup()
  localStorage.clear()
  forgetCsrfToken()
})

/** Opens the app and returns the calls that changed something. */
function open(navigation: 'navigate' | 'reload', signedIn = true) {
  const calls: { url: string; body: unknown }[] = []
  Object.defineProperty(performance, 'getEntriesByType', { configurable: true, value: () => [{ type: navigation }] })
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = input as string
    if (url.endsWith('/csrf')) return Promise.resolve(new Response(JSON.stringify({ token: 't' })))
    if (url.endsWith('/me')) return Promise.resolve(signedIn ? new Response(JSON.stringify(user)) : new Response('{}', { status: 401 }))
    if (init?.method === 'POST') {
      calls.push({ url, body: typeof init.body === 'string' ? JSON.parse(init.body) : null })
      return Promise.resolve(url.endsWith('/logout') ? new Response(null, { status: 204 }) : new Response(JSON.stringify(user)))
    }
    return new Promise(() => undefined)
  })
  render(<QueryClientProvider client={createQueryClient()}><MemoryRouter><App /></MemoryRouter></QueryClientProvider>)
  return calls
}

test('opening the site signs out and asks to sign in again', async () => {
  const calls = open('navigate')
  expect(await screen.findByRole('button', { name: 'Đăng nhập' })).toBeTruthy()
  expect(calls.map((c) => c.url)).toEqual(['/api/auth/logout'])
})

test('opening the site keeps a user who asked to be remembered', async () => {
  localStorage.setItem('remember', '1')
  open('navigate')
  expect(await screen.findByRole('button', { name: 'Đăng xuất' })).toBeTruthy()
})

test('a reload keeps the user signed in', async () => {
  open('reload')
  expect(await screen.findByRole('button', { name: 'Đăng xuất' })).toBeTruthy()
})

test('a visitor can create an account', async () => {
  const calls = open('navigate', false)
  const typing = userEvent.setup()
  await typing.click(await screen.findByRole('button', { name: 'Đăng ký' }))
  await typing.type(screen.getByLabelText('Tên của bạn'), 'Lan')
  await typing.type(screen.getByLabelText('Email'), 'lan@test.example')
  await typing.type(screen.getByLabelText(/Mật khẩu/), 'matkhau-123')
  await typing.click(screen.getByRole('button', { name: 'Tạo tài khoản' }))
  expect(await screen.findByRole('button', { name: 'Đăng xuất' })).toBeTruthy()
  expect(calls).toEqual([{ url: '/api/auth/register', body: { displayName: 'Lan', email: 'lan@test.example', password: 'matkhau-123', rememberMe: false } }])
})

/** The sign-in screen with a server that can, or cannot, send email. */
function openSignIn(canSendEmail: boolean) {
  const calls: { url: string; body: unknown }[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = input as string
    if (url.endsWith('/csrf')) return Promise.resolve(new Response(JSON.stringify({ token: 't' })))
    if (url.endsWith('/options')) return Promise.resolve(new Response(JSON.stringify({ canSendEmail })))
    if (init?.method !== 'POST') return Promise.resolve(new Response('{}', { status: 401 }))
    calls.push({ url, body: typeof init.body === 'string' ? JSON.parse(init.body) : null })
    return Promise.resolve(new Response(null, { status: 204 }))
  })
  render(<QueryClientProvider client={createQueryClient()}><MemoryRouter><App /></MemoryRouter></QueryClientProvider>)
  return calls
}

test('a forgotten password is replaced with the code from the email', async () => {
  const calls = openSignIn(true)
  const typing = userEvent.setup()
  await typing.click(await screen.findByRole('button', { name: 'Đăng nhập' }))
  await typing.click(screen.getByRole('button', { name: 'Quên mật khẩu?' }))
  await typing.type(screen.getByLabelText(/Email/), 'lan@test.example')
  await typing.click(screen.getByRole('button', { name: 'Gửi mã' }))
  await typing.type(await screen.findByLabelText('Mã 6 số'), '012345')
  await typing.type(screen.getByLabelText(/Mật khẩu mới/), 'matkhau-456')
  await typing.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }))
  expect(await screen.findByText(/Đã đổi mật khẩu/)).toBeTruthy()
  expect(calls).toEqual([
    { url: '/api/auth/password/forgot', body: { email: 'lan@test.example' } },
    { url: '/api/auth/password/reset', body: { email: 'lan@test.example', code: '012345', newPassword: 'matkhau-456' } },
  ])
})

test('without a mail account the app says the password cannot be reset', async () => {
  openSignIn(false)
  const typing = userEvent.setup()
  await typing.click(await screen.findByRole('button', { name: 'Đăng nhập' }))
  await typing.click(screen.getByRole('button', { name: 'Quên mật khẩu?' }))
  expect(await screen.findByText(/chưa bật gửi email/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Gửi mã' })).toBeNull()
})
