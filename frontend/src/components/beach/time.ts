/** The three looks of the sky. Their colours live in tokens.css under body.beach-dusk and body.beach-night. */
export type SkyTime = 'day' | 'dusk' | 'night'

/** 5:00 to 16:59 is day, 17:00 to 18:59 is sunset, the rest is night. */
export function skyAt(hour: number): SkyTime {
  if (hour >= 5 && hour < 17) return 'day'
  if (hour >= 17 && hour < 19) return 'dusk'
  return 'night'
}

/** "?gio=18" previews an hour; anything that is not a whole hour from 0 to 23 is ignored. */
export function previewHour(search: string): number | null {
  const value = new URLSearchParams(search).get('gio')
  if (value === null || value.trim() === '') return null
  const hour = Number(value)
  return Number.isInteger(hour) && hour >= 0 && hour < 24 ? hour : null
}

/** Seconds the ship takes to cross the sea once. */
export const shipLap = 180

/** How far along its crossing the ship is, from 0 to 1. Taken from the clock, so every reload agrees. */
export function shipProgress(nowMs: number): number {
  return ((nowMs / 1000) % shipLap) / shipLap
}
