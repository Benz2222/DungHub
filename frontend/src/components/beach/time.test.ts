import { expect, test } from 'vitest'
import { skyFor } from '../theme'
import { previewHour, shipLap, shipProgress, skyAt } from './time'
import { placeSkins } from './skins'

test('the sky follows the hour: day from 5, sunset from 17, night from 19', () => {
  expect([4, 5, 12, 16, 17, 18, 19, 23, 0].map(skyAt)).toEqual(['night', 'day', 'day', 'day', 'dusk', 'dusk', 'night', 'night', 'night'])
})

test('a fixed choice ignores the hour', () => {
  expect(skyFor('light', 22)).toBe('day')
  expect(skyFor('dark', 10)).toBe('night')
  expect(skyFor('auto', 18)).toBe('dusk')
})

test('?gio= takes only a whole hour from 0 to 23', () => {
  expect(previewHour('?gio=18')).toBe(18)
  expect(previewHour('?gio=0')).toBe(0)
  for (const bad of ['', '?gio=', '?gio=24', '?gio=-1', '?gio=7.5', '?gio=abc']) expect(previewHour(bad)).toBeNull()
})

test('the ship position comes from the clock: one lap every 180 seconds', () => {
  expect(shipLap).toBe(180)
  expect(shipProgress(0)).toBe(0)
  expect(shipProgress(90_000)).toBe(0.5)
  expect(shipProgress(180_000)).toBe(0)
  // A reload at the same moment puts the ship at the same place.
  const now = Date.UTC(2026, 11, 15, 7, 10, 45)
  expect(shipProgress(now)).toBe(shipProgress(now))
  expect(shipProgress(now + 45_000) - shipProgress(now)).toBeCloseTo(0.25)
})

test('a picture in the folder shows up even without a line in skins.json', () => {
  const skins = placeSkins({
    skins: [{ file: 'a.png', name: 'A', where: 'water', side: 'right', x: 4, y: 6, width: 150, surf: true }, { file: 'missing.png' }, 'junk'],
    files: ['a.png', 'new-friend.png'],
  })
  expect(skins.map((s) => s.file)).toEqual(['a.png', 'new-friend.png'])
  expect(skins[0]).toMatchObject({ where: 'water', side: 'right', surf: true, width: 150 })
  expect(skins[1]).toMatchObject({ name: 'New friend', where: 'water', width: 140, phone: false })
})

test('a broken skins.json still shows every picture', () => {
  expect(placeSkins({ skins: { not: 'a list' }, files: ['x.png', 'y.png'] }).map((s) => s.where)).toEqual(['water', 'sand'])
})
