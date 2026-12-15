import { expect, test } from 'vitest'
import { usesCoding } from './TodayPage'

const none = { gitHubConfigured: false, commitsThisWeek: 0, leetcodeDoneToday: false, leetcodeStreak: 0 }

test('the coding card stays hidden for someone who never set GitHub or ticked LeetCode', () => {
  expect(usesCoding(none)).toBe(false)
})

test('a GitHub name or a LeetCode tick brings the coding card', () => {
  expect(usesCoding({ ...none, gitHubConfigured: true })).toBe(true)
  expect(usesCoding({ ...none, leetcodeDoneToday: true })).toBe(true)
  expect(usesCoding({ ...none, leetcodeStreak: 3 })).toBe(true)
  expect(usesCoding({ ...none, commitsThisWeek: 2 })).toBe(true)
})
