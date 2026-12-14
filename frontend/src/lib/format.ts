// The app shows Vietnam time wherever the browser is. Vietnam is UTC+7 all year.
const timeZone = 'Asia/Ho_Chi_Minh'
const weekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

const dateParts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
const timeParts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' })

/** Instant to yyyy-MM-dd in Vietnam. */
export const toDate = (instant: string | Date) => dateParts.format(new Date(instant))
/** Instant to HH:mm in Vietnam. */
export const toTime = (instant: string | Date) => timeParts.format(new Date(instant))
export const today = () => toDate(new Date())

/** Value for a datetime-local input, and back. */
export const toLocalInput = (instant: string) => `${toDate(instant)}T${toTime(instant)}`
export const fromLocalInput = (value: string) => new Date(`${value}:00+07:00`).toISOString()

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

export const startOfWeek = (date: string) => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7))

export function addMonths(month: string, count: number) {
  const [year = 0, index = 1] = month.split('-').map(Number)
  return new Date(Date.UTC(year, index - 1 + count, 1)).toISOString().slice(0, 7)
}

/** 14/12 */
export const shortDate = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`
/** 14/12/2026 */
export const fullDate = (date: string) => `${shortDate(date)}/${date.slice(0, 4)}`
/** Thứ Hai, 14/12 */
export const weekdayDate = (date: string) => `${weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()]}, ${shortDate(date)}`
/** Tháng 12/2026 */
export const monthName = (month: string) => `Tháng ${Number(month.slice(5, 7))}/${month.slice(0, 4)}`

/** How far an instant is from today, in words. */
export function relativeDay(instant: string, now: string = today()) {
  const days = daysBetween(now, toDate(instant))
  if (days === 0) return 'Hôm nay'
  if (days === 1) return 'Ngày mai'
  if (days === -1) return 'Hôm qua'
  return weekdayDate(toDate(instant))
}

/** 1.240.000đ */
export const money = (amount: number) => `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}đ`

/** 1,24tr or 680k, for tight spaces. */
export function shortMoney(amount: number) {
  if (amount >= 1_000_000) return `${(Math.floor(amount / 10_000) / 100).toString().replace('.', ',')}tr`
  return amount >= 1_000 ? `${Math.floor(amount / 1_000)}k` : `${amount}đ`
}
