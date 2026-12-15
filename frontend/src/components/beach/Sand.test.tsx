import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { Sand } from './Sand'

afterEach(cleanup)

test('the beach ball rolls only when no ball picture takes its place', () => {
  const { container, rerender } = render(<Sand sky="day" ownBall={false} />)
  expect(container.querySelector('.bs-beachball')).not.toBeNull()
  rerender(<Sand sky="day" ownBall />)
  expect(container.querySelector('.bs-beachball')).toBeNull()
})

test('fireflies come out only at night', () => {
  const { container, rerender } = render(<Sand sky="dusk" ownBall />)
  expect(container.querySelectorAll('.bs-firefly')).toHaveLength(0)
  rerender(<Sand sky="night" ownBall />)
  expect(container.querySelectorAll('.bs-firefly')).toHaveLength(14)
})
