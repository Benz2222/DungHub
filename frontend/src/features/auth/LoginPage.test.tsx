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

/** A visitor who is not signed in. Wrong passwords only; a skin list when one is given. */
function openBeach(skins?: { skins: unknown; files: string[] }) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = input as string
    if (url.endsWith('/csrf')) return Promise.resolve(new Response(JSON.stringify({ token: 't' })))
    if (url.endsWith('/options')) return Promise.resolve(new Response(JSON.stringify({ canSendEmail: true })))
    if (url === '/__skins/list') return Promise.resolve(skins ? new Response(JSON.stringify(skins)) : new Response('', { status: 404 }))
    if (url.endsWith('/login')) return Promise.resolve(new Response(JSON.stringify({ detail: 'Email hoặc mật khẩu chưa đúng.' }), { status: 401 }))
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

test('the sea button goes from the hour to day, to night, and back, and remembers it', async () => {
  const user = openBeach()
  await user.click(await screen.findByRole('button', { name: /^Biển theo giờ\./ }))
  expect(document.documentElement.dataset.sky).toBe('day')
  expect(document.documentElement.dataset.theme).toBe('light')
  expect(localStorage.getItem('theme')).toBe('light')
  await user.click(screen.getByRole('button', { name: /^Biển ban ngày\./ }))
  expect(document.documentElement.dataset.sky).toBe('night')
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('theme')).toBe('dark')
  await user.click(screen.getByRole('button', { name: /^Biển ban đêm\./ }))
  expect(localStorage.getItem('theme')).toBeNull()
  expect(screen.getByRole('button', { name: /^Biển theo giờ\./ })).toBeTruthy()
})

test('"?gio=18" shows the sunset sky', async () => {
  window.history.replaceState(null, '', '/?gio=18')
  openBeach()
  await topButton('Đăng nhập')
  expect(document.documentElement.dataset.sky).toBe('dusk')
  expect(document.documentElement.dataset.theme).toBe('light')
})

test('a wrong password shows the error and the animals shake their heads', async () => {
  const user = openBeach()
  await user.click(await topButton('Đăng nhập'))
  await user.type(screen.getByLabelText('Tài khoản'), 'sai@example.com')
  await user.type(screen.getByLabelText('Mật khẩu'), 'sai-mat-khau-1')
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đăng nhập' }))
  expect(await screen.findByText('Email hoặc mật khẩu chưa đúng.')).toBeTruthy()
  await waitFor(() => expect(document.querySelector('.beach-scene.mood-shake')).not.toBeNull())
})

test('without skins.json the drawn animals are on the beach', async () => {
  openBeach()
  await topButton('Đăng nhập')
  const scene = document.querySelector('.beach-scene') as HTMLElement
  expect(scene.getAttribute('aria-hidden')).toBe('true')
  for (const animal of ['f-turtle', 'f-puffer', 'f-whale', 'f-crab', 'f-octo']) expect(scene.querySelector(`.${animal}`)).not.toBeNull()
  await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith('/__skins/list', expect.anything()))
  expect(scene.querySelector('.skin')).toBeNull()
  expect(scene.classList.contains('skinned')).toBe(false)
  // Decoration never takes the keyboard.
  expect(scene.querySelectorAll('button, a, input, [tabindex]')).toHaveLength(0)
})

test('with a skin list, the pictures replace the drawn animals', async () => {
  openBeach({ skins: [{ file: 'one.png', where: 'water', side: 'left', x: 3, y: 4, width: 200 }], files: ['one.png', 'two.png'] })
  await topButton('Đăng nhập')
  await waitFor(() => expect(document.querySelectorAll('.beach-scene .skin img')).toHaveLength(2))
  expect(document.querySelector('.beach-scene')?.classList.contains('skinned')).toBe(true)
  expect(document.querySelector<HTMLImageElement>('.skin img')?.getAttribute('src')).toBe('/__skins/one.png')
})
