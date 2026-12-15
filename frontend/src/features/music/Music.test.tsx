import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { fadeAt, MusicControls, playerVolume, MusicProvider, musicKey, track, volumeKey } from './Music'
import { loadYouTubeApi, PlayerState, type YouTubePlayerOptions } from './youtube'

vi.mock('./youtube', async importOriginal => ({ ...await importOriginal<typeof import('./youtube')>(), loadYouTubeApi: vi.fn() }))

class FakePlayer {
  static last: FakePlayer | null = null
  options: YouTubePlayerOptions
  time: number = track.start
  playVideo = vi.fn()
  pauseVideo = vi.fn()
  setVolume = vi.fn()
  muted = false
  isMuted = () => this.muted
  unMute = vi.fn(() => { this.muted = false })
  loadVideoById = vi.fn()
  seekTo = vi.fn()
  destroy = vi.fn()
  getPlayerState = () => -1
  getCurrentTime = () => this.time
  constructor(_element: HTMLElement, options: YouTubePlayerOptions) {
    this.options = options
    FakePlayer.last = this
  }
}

const load = vi.mocked(loadYouTubeApi)
beforeEach(() => {
  localStorage.clear()
  FakePlayer.last = null
  load.mockResolvedValue({ Player: FakePlayer })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function setup() {
  render(<MusicProvider><MusicControls /><button>Nút khác</button></MusicProvider>)
  return userEvent.setup()
}

async function readyPlayer() {
  await waitFor(() => expect(FakePlayer.last).not.toBeNull())
  const player = FakePlayer.last as FakePlayer
  act(() => player.options.events.onReady())
  return player
}

test('music is on when the site opens, and plays the part from 5:48 to 8:50 from youtube-nocookie', async () => {
  setup()
  expect(screen.getByRole('button', { name: 'Tắt nhạc nền' })).toBeTruthy()
  const player = await readyPlayer()
  expect(player.playVideo).toHaveBeenCalled()
  expect(player.options.host).toBe('https://www.youtube-nocookie.com')
  expect(player.options.videoId).toBe('e58VvFouyoY')
  expect(player.options.playerVars).toMatchObject({ start: 348, end: 530 })
})

test('turning the music off pauses it and is remembered, so the next visit loads nothing', async () => {
  const user = setup()
  const player = await readyPlayer()
  await user.click(screen.getByRole('button', { name: 'Tắt nhạc nền' }))
  expect(player.pauseVideo).toHaveBeenCalled()
  expect(localStorage.getItem(musicKey)).toBe('off')
  expect(screen.getByRole('button', { name: 'Bật nhạc nền' })).toBeTruthy()

  cleanup()
  load.mockClear()
  setup()
  expect(screen.getByRole('button', { name: 'Bật nhạc nền' })).toBeTruthy()
  await act(() => Promise.resolve())
  expect(load).not.toHaveBeenCalled()
})

test('turning it back on loads the player and plays, and is remembered', async () => {
  localStorage.setItem(musicKey, 'off')
  const user = setup()
  await user.click(screen.getByRole('button', { name: 'Bật nhạc nền' }))
  const player = await readyPlayer()
  expect(player.playVideo).toHaveBeenCalled()
  expect(localStorage.getItem(musicKey)).toBe('on')
  expect(screen.getByRole('button', { name: 'Tắt nhạc nền' })).toBeTruthy()
})

test('the volume starts at 30% and a change is remembered', async () => {
  setup()
  const slider = screen.getByRole<HTMLInputElement>('slider', { name: 'Âm lượng nhạc' })
  expect(slider.value).toBe('30')
  const player = await readyPlayer()
  fireEvent.change(slider, { target: { value: '60' } })
  expect(localStorage.getItem(volumeKey)).toBe('60')
  expect(player.setVolume).toHaveBeenLastCalledWith(0) // 5:48 exactly is the start of the fade in.

  cleanup()
  setup()
  expect(screen.getByRole<HTMLInputElement>('slider', { name: 'Âm lượng nhạc' }).value).toBe('60')
})

test('when the browser blocks sound, the next click elsewhere starts it, but a click on the music button does not', async () => {
  const user = setup()
  const player = await readyPlayer()
  player.playVideo.mockClear()
  await user.click(screen.getByRole('button', { name: 'Nút khác' }))
  expect(player.playVideo).toHaveBeenCalledTimes(1)

  player.playVideo.mockClear()
  await user.click(screen.getByRole('button', { name: 'Tắt nhạc nền' }))
  expect(player.playVideo).not.toHaveBeenCalled()
  expect(player.pauseVideo).toHaveBeenCalled()
})

test('a removed or blocked video shows a message instead of breaking the app', async () => {
  setup()
  const player = await readyPlayer()
  act(() => player.options.events.onError({ data: 150 }))
  expect(screen.getByRole('button', { name: 'Không phát được nhạc, bấm để thử lại' })).toBeTruthy()
  expect(screen.getByText('Không phát được nhạc')).toBeTruthy()
  expect(player.destroy).toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Nút khác' })).toBeTruthy()
})

test('a YouTube script that cannot load shows the same message', async () => {
  load.mockRejectedValue(new Error('blocked'))
  setup()
  expect(await screen.findByText('Không phát được nhạc')).toBeTruthy()
})

test('at 8:50 the music goes back to 5:48', async () => {
  setup()
  const player = await readyPlayer()
  act(() => player.options.events.onStateChange({ data: PlayerState.Ended }))
  expect(player.loadVideoById).toHaveBeenCalledWith({ videoId: track.videoId, startSeconds: 348, endSeconds: 530 })
})

test('the music fades out before 8:50, jumps back, then fades in', async () => {
  setup()
  const player = await readyPlayer()
  vi.useFakeTimers()
  act(() => player.options.events.onStateChange({ data: PlayerState.Playing }))

  player.time = 400
  act(() => { vi.advanceTimersByTime(200) })
  expect(player.setVolume).toHaveBeenLastCalledWith(playerVolume(30))

  player.time = 527.5
  act(() => { vi.advanceTimersByTime(200) })
  expect(player.setVolume).toHaveBeenLastCalledWith(playerVolume(30, 0.5))

  player.time = 529.8
  act(() => { vi.advanceTimersByTime(200) })
  expect(player.seekTo).toHaveBeenCalledWith(348, true)
})

test('fade: silent at both ends, full volume in between', () => {
  expect(fadeAt(348)).toBe(0)
  expect(fadeAt(349.5)).toBe(0.5)
  expect(fadeAt(351)).toBe(1)
  expect(fadeAt(450)).toBe(1)
  expect(fadeAt(527.5)).toBe(0.5)
  expect(fadeAt(530)).toBe(0)
})

test('the slider is silent only at 0 and steps down evenly to the ear, without a stuck top', () => {
  expect(playerVolume(0)).toBe(0)
  expect(playerVolume(1)).toBe(1)
  expect(playerVolume(10)).toBe(1)
  expect(playerVolume(25)).toBe(6)
  expect(playerVolume(50)).toBe(25)
  expect(playerVolume(75)).toBe(56)
  expect(playerVolume(90)).toBe(81)
  expect(playerVolume(100)).toBe(100)
  expect(playerVolume(50, 0)).toBe(0)
  for (let slider = 1; slider < 100; slider++) expect(playerVolume(slider + 1)).toBeGreaterThanOrEqual(playerVolume(slider))
  // The top fifth still changes the sound a lot, instead of sounding all the same.
  expect(playerVolume(100) - playerVolume(80)).toBeGreaterThanOrEqual(30)
})

test('raising the volume from 0 lifts the mute YouTube puts on at 0', async () => {
  setup()
  const player = await readyPlayer()
  player.time = 400
  player.muted = true
  fireEvent.change(screen.getByRole('slider', { name: 'Âm lượng nhạc' }), { target: { value: '20' } })
  expect(player.unMute).toHaveBeenCalled()
  expect(player.setVolume).toHaveBeenLastCalledWith(playerVolume(20))
})
