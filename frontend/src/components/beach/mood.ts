import { useSyncExternalStore } from 'react'

/** How the animals on the beach feel: a jump for joy or a shake of the head. */
export type Mood = 'cheer' | 'shake' | null

let mood: Mood = null
let timer: number | undefined
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function set(next: Mood) {
  mood = next
  listeners.forEach((listener) => listener())
}

export const useMood = () => useSyncExternalStore(subscribe, () => mood)

/** Plays the reaction once (two hops or two shakes) and then calms down. */
export function react(next: 'cheer' | 'shake') {
  window.clearTimeout(timer)
  // Clear first so the same reaction twice in a row still restarts the animation.
  set(null)
  window.requestAnimationFrame(() => set(next))
  timer = window.setTimeout(() => set(null), 1100)
}
