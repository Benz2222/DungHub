import { IconClock, IconMoon, IconSun } from '@tabler/icons-react'
import { setThemeMode, useTheme, type ThemeMode } from './theme'

const next: Record<ThemeMode, ThemeMode> = { auto: 'light', light: 'dark', dark: 'auto' }
const labels: Record<ThemeMode, string> = { auto: 'Biển theo giờ', light: 'Biển ban ngày', dark: 'Biển ban đêm' }
const icons = { auto: IconClock, light: IconSun, dark: IconMoon }

/** Cycles the sea: by the real hour, always day, always night. The choice is remembered on this device. */
export function ThemeButton() {
  const { mode } = useTheme()
  const Icon = icons[mode]
  return (
    <button type="button" className="theme-btn" onClick={() => setThemeMode(next[mode])} aria-label={`${labels[mode]}. Đổi sang ${labels[next[mode]].toLowerCase()}`}>
      <Icon size={20} aria-hidden />
      <span>{labels[mode]}</span>
    </button>
  )
}
