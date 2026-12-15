import { useLayoutEffect } from 'react'
import { useTheme } from '../theme'
import type { SkyTime } from './time'

const classes: Record<SkyTime, string> = { day: 'beach-day', dusk: 'beach-dusk', night: 'beach-night' }

/**
 * The time of day on the sign-in beach: the real hour, "?gio=N", or the fixed choice of the sea button
 * (see theme.ts). It is put on <body> as beach-day, beach-dusk or beach-night, and tokens.css swaps the
 * --beach-* colours from there. Taken off again when the beach goes away.
 */
export function useTimeOfDay(): SkyTime {
  const { sky } = useTheme()
  useLayoutEffect(() => {
    const name = classes[sky]
    document.body.classList.add(name)
    return () => document.body.classList.remove(name)
  }, [sky])
  return sky
}
