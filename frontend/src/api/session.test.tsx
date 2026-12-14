import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../App'
import { createQueryClient } from './hooks'

afterEach(cleanup)

/** Opens the app with a sign-in cookie that is still valid. */
function open(demoMode: boolean, navigation: 'navigate' | 'reload') {
  Object.defineProperty(performance, 'getEntriesByType', { configurable: true, value: () => [{ type: navigation }] })
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = input as string
    if (url.endsWith('/info')) return Promise.resolve(new Response(JSON.stringify({ demoMode })))
    if (url.endsWith('/me')) return Promise.resolve(new Response(JSON.stringify({ displayName: 'A', email: 'a', aiProvider: 'None' })))
    return new Promise(() => undefined)
  })
  render(<QueryClientProvider client={createQueryClient()}><MemoryRouter><App /></MemoryRouter></QueryClientProvider>)
}

test('opening the demo link asks to sign in again', async () => {
  open(true, 'navigate')
  expect(await screen.findByRole('button', { name: 'Vào xem bản demo' })).toBeTruthy()
})

test('reloading the demo keeps the visitor signed in', async () => {
  open(true, 'reload')
  expect(await screen.findByRole('button', { name: 'Đăng xuất' })).toBeTruthy()
})

test('the real app stays signed in when opened from a link', async () => {
  open(false, 'navigate')
  expect(await screen.findByRole('button', { name: 'Đăng xuất' })).toBeTruthy()
})
