import type { ScheduleType, Tone } from '../../api/types'

/** Label and colour of each kind of schedule item. */
export const scheduleTypes: Record<ScheduleType, { label: string; tone: Tone; reminderDays: number[] }> = {
  Class: { label: 'Buổi học', tone: 'blue', reminderDays: [] },
  Exam: { label: 'Lịch thi', tone: 'purple', reminderDays: [1, 2] },
  Deadline: { label: 'Deadline', tone: 'red', reminderDays: [1, 2] },
  Interview: { label: 'Phỏng vấn', tone: 'yellow', reminderDays: [1, 2] },
  Other: { label: 'Khác', tone: 'green', reminderDays: [] },
}
