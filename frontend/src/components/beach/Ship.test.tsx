import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { Ship } from './Ship'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('the ship starts its lap where the clock says, so a reload keeps it in place', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(120_000)
  const { container } = render(<Ship />)
  const ship = container.querySelector<HTMLElement>('.bs-ship')
  expect(ship?.style.animationDelay).toBe('-120s')
  expect(ship?.style.animationDuration).toBe('180s')
})
