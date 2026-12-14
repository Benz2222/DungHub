import { expect, test } from 'vitest'
import { addDays, addMonths, fromLocalInput, money, relativeDay, shortMoney, startOfWeek, toDate, toLocalInput, weekdayDate } from './format'

test('money is grouped the Vietnamese way', () => {
  expect(money(1_240_000)).toBe('1.240.000đ')
  expect(money(500)).toBe('500đ')
  expect(shortMoney(1_240_000)).toBe('1,24tr')
  expect(shortMoney(2_000_000)).toBe('2tr')
  expect(shortMoney(35_000)).toBe('35k')
})

test('instants are shown on the Vietnam day', () => {
  expect(toDate('2026-12-14T16:59:00Z')).toBe('2026-12-14')
  expect(toDate('2026-12-14T17:00:00Z')).toBe('2026-12-15')
  expect(weekdayDate('2026-12-14')).toBe('Thứ Hai, 14/12')
})

test('datetime-local values are read as Vietnam time', () => {
  expect(fromLocalInput('2026-12-17T14:00')).toBe('2026-12-17T07:00:00.000Z')
  expect(toLocalInput('2026-12-17T07:00:00Z')).toBe('2026-12-17T14:00')
})

test('calendar steps cross months and years', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(startOfWeek('2026-12-20')).toBe('2026-12-14')
  expect(addMonths('2026-12', 1)).toBe('2027-01')
  expect(addMonths('2027-01', -1)).toBe('2026-12')
})

test('near days are named', () => {
  expect(relativeDay('2026-12-14T17:30:00Z', '2026-12-14')).toBe('Ngày mai')
  expect(relativeDay('2026-12-14T01:00:00Z', '2026-12-14')).toBe('Hôm nay')
  expect(relativeDay('2026-12-17T07:00:00Z', '2026-12-14')).toBe('Thứ Năm, 17/12')
})
