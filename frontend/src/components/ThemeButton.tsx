import { IconMoon, IconSun } from '@tabler/icons-react'
import { useState } from 'react'

/** Switches the sea between day and night, and remembers the choice on this device. */
export function ThemeButton() {
  const [night, setNight] = useState(document.documentElement.dataset.theme === 'dark')
  function toggle() {
    const theme = night ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
    setNight(!night)
  }
  const label = night ? 'Biển ban ngày' : 'Biển ban đêm'
  return (
    <button type="button" className="theme-btn" onClick={toggle} aria-label={`Đổi sang ${label.toLowerCase()}`}>
      {night ? <IconSun size={20} aria-hidden /> : <IconMoon size={20} aria-hidden />}
      <span>{label}</span>
    </button>
  )
}
