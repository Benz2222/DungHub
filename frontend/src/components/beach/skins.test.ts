import { expect, test } from 'vitest'
import { placeSkins } from './skins'

test('an entry of skins.json keeps its spot, size and phone place', () => {
  const [skin] = placeSkins({
    skins: [{ file: 'a.png', name: 'A', where: 'sand', side: 'right', x: 4, y: 3, min: 180, vw: 17, width: 260, phone: { x: 1, width: 150 } }],
    files: ['a.png'],
  })
  expect(skin).toEqual({ file: 'a.png', name: 'A', where: 'sand', side: 'right', x: 4, y: 3, min: 180, vw: 17, max: 260, surf: false, phone: { x: 1, width: 150 } })
})

test('an entry whose picture is missing is skipped', () => {
  expect(placeSkins({ skins: [{ file: 'gone.png', where: 'water' }], files: [] })).toEqual([])
})

test('a picture that skins.json does not list still shows up, in a free spot and hidden on a phone', () => {
  const [skin] = placeSkins({ skins: [], files: ['new_friend.png'] })
  expect(skin).toMatchObject({ file: 'new_friend.png', name: 'New friend', where: 'water', phone: null })
})

test('only one ball rolls on the beach, and never on a phone', () => {
  const skins = placeSkins({ skins: [{ file: 'b1.svg', where: 'ball', phone: true }, { file: 'b2.svg', where: 'ball' }], files: ['b1.svg', 'b2.svg'] })
  expect(skins.filter((skin) => skin.where === 'ball').map((skin) => skin.file)).toEqual(['b1.svg'])
  expect(skins[0]?.phone).toBeNull()
})

test('a broken skins.json still shows the pictures', () => {
  expect(placeSkins({ skins: 'oops', files: ['x.png'] })).toHaveLength(1)
})
