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

test.each([
  ['10', 'day', 'light'],
  ['18', 'dusk', 'light'],
  ['21', 'night', 'dark'],
])('"?gio=%s" paints the beach for that hour', async (hour, sky, theme) => {
  window.history.replaceState(null, '', `/?gio=${hour}`)
  openBeach()
  await topButton('Đăng nhập')
  expect(document.documentElement.dataset.sky).toBe(sky)
  expect(document.documentElement.dataset.theme).toBe(theme)
  expect(document.body.classList.contains(`beach-${sky}`)).toBe(true)
  // Only one time of day at once.
  expect(['day', 'dusk', 'night'].filter((t) => document.body.classList.contains(`beach-${t}`))).toEqual([sky])
  // Stars, fireflies and the moon only at night.
  const night = sky === 'night'
  expect(document.querySelectorAll('.bs-star').length > 0).toBe(night)
  expect(document.querySelectorAll('.bs-firefly').length > 0).toBe(night)
  expect(document.querySelector('.bs-moon') !== null).toBe(night)
})

test('the sea button repaints the beach at once', async () => {
  window.history.replaceState(null, '', '/?gio=18')
  const user = openBeach()
  await user.click(await screen.findByRole('button', { name: /^Biển theo giờ\./ }))
  expect(document.body.classList.contains('beach-day')).toBe(true)
  expect(document.body.classList.contains('beach-dusk')).toBe(false)
  await user.click(screen.getByRole('button', { name: /^Biển ban ngày\./ }))
  expect(document.body.classList.contains('beach-night')).toBe(true)
})

test('a wrong password shows the error and the animals shake their heads', async () => {
  const user = openBeach()
  await user.click(await topButton('Đăng nhập'))
  await user.type(screen.getByLabelText('Tài khoản'), 'sai@example.com')
  await user.type(screen.getByLabelText('Mật khẩu'), 'sai-mat-khau-1')
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đăng nhập' }))
  expect(await screen.findByText('Email hoặc mật khẩu chưa đúng.')).toBeTruthy()
  await waitFor(() => expect(document.querySelector('.bs-scene.bs-mood-shake')).not.toBeNull())
})

test('without skins.json: the painted beach only, no pictures, and a plain beach ball', async () => {
  openBeach()
  await topButton('Đăng nhập')
  const scene = document.querySelector('.bs-scene') as HTMLElement
  expect(scene.getAttribute('aria-hidden')).toBe('true')
  for (const piece of ['bs-sky', 'bs-sun', 'bs-island', 'bs-sea', 'bs-wash', 'bs-sand', 'bs-palm', 'bs-umbrella', 'bs-ship', 'bs-beachball']) expect(scene.querySelector(`.${piece}`)).not.toBeNull()
  expect(scene.querySelectorAll('.bs-sailboat')).toHaveLength(2)
  expect(scene.querySelectorAll('.bs-cloud').length).toBeGreaterThanOrEqual(3)
  await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith('/__skins/list', expect.anything()))
  expect(scene.querySelector('.bs-skin, .bs-skin-ball, img')).toBeNull()
  expect(scene.classList.contains('bs-skinned')).toBe(false)
  // Decoration never takes the keyboard.
  expect(scene.querySelectorAll('button, a, input, [tabindex]')).toHaveLength(0)
})

test('with a skin list, the pictures go on the beach and a ball picture replaces the beach ball', async () => {
  openBeach({
    skins: [
      { file: 'one.png', where: 'water', side: 'left', x: 9, y: 5, min: 150, vw: 15, width: 230 },
      { file: 'ball.svg', where: 'ball' },
    ],
    files: ['one.png', 'two.png', 'ball.svg'],
  })
  await topButton('Đăng nhập')
  await waitFor(() => expect(document.querySelectorAll('.bs-scene .bs-skin img')).toHaveLength(2))
  const scene = document.querySelector('.bs-scene') as HTMLElement
  expect(scene.classList.contains('bs-skinned')).toBe(true)
  const first = scene.querySelector<HTMLElement>('.bs-skin')
  expect(first?.querySelector('img')?.getAttribute('src')).toBe('/__skins/one.png')
  expect(first?.style.width).toBe('clamp(150px, 15vw, 230px)')
  expect(first?.classList.contains('bs-on-water')).toBe(true)
  expect(scene.querySelector('.bs-skin-ball img')?.getAttribute('src')).toBe('/__skins/ball.svg')
  expect(scene.querySelector('.bs-beachball')).toBeNull()
})
