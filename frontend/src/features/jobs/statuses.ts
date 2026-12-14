import type { ApplicationStatus, Tone } from '../../api/types'

export const statuses: Record<ApplicationStatus, { label: string; tone: Tone }> = {
  Saved: { label: 'Đã lưu', tone: 'purple' },
  Applied: { label: 'Đã nộp', tone: 'blue' },
  Interview: { label: 'Phỏng vấn', tone: 'yellow' },
  Offer: { label: 'Offer', tone: 'green' },
  Rejected: { label: 'Trượt', tone: 'red' },
  Withdrawn: { label: 'Đã rút', tone: 'orange' },
}

export const statusOrder = Object.keys(statuses) as ApplicationStatus[]
