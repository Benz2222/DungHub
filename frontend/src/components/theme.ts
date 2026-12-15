import { useEffect, useSyncExternalStore } from 'react'
import { previewHour, skyAt, type SkyTime } from './beach/time'

/** "auto" follows the real hour; "light" and "dark" are fixed by the user. */
export type ThemeMode = 'auto' | 'light' | 'dark'

const storageKey = 'theme'

interface ThemeState { mode: ThemeMode; sky: SkyTime }

function readMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(storageKey)
    return saved === 'light' || saved === 'dark' ? saved : 'auto'
  } catch {
    return 'auto'
  }
}

/** The sky for a mode at an hour. A fixed mode ignores the clock. */
export function skyFor(mode: ThemeMode, hour: number): SkyTime {
  if (mode === 'light') return 'day'
  if (mode === 'dark') return 'night'
  return skyAt(hour)
}

const hourNow = () => previewHour(window.location.search) ?? new Date().getHours()

let state: ThemeState = { mode: 'auto', sky: 'day' }
const listeners = new Set<() => void>()

function update(mode: ThemeMode) {
  const sky = skyFor(mode, hourNow())
  if (state.mode !== mode || state.sky !== sky) state = { mode, sky }
  // Night is the dark theme; day and sunset use the light one.
  document.documentElement.dataset.theme = sky === 'night' ? 'dark' : 'light'
  document.documentElement.dataset.sky = sky
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const useTheme = () => useSyncExternalStore(subscribe, () => state)

export function setThemeMode(mode: ThemeMode) {
  try {
    if (mode === 'auto') localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, mode)
  } catch {
    // Storage can be blocked; the choice then lasts until the page closes.
  }
  update(mode)
}

/** Mounted once at the top. Rechecks the hour every minute while the tab is visible. */
export function useSkyClock() {
  useEffect(() => {
    update(readMode())
    let timer: number | undefined
    const start = () => {
      window.clearInterval(timer)
      timer = document.hidden ? undefined : window.setInterval(() => update(state.mode), 60_000)
      if (!document.hidden) update(state.mode)
    }
    start()
    document.addEventListener('visibilitychange', start)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', start)
    }
  }, [])
}
