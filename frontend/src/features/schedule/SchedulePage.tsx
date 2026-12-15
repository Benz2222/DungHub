import { IconBell, IconChevronLeft, IconChevronRight, IconPencil, IconPlus } from '@tabler/icons-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api/client'
import { useSchedule, useWrite } from '../../api/hooks'
import type { ScheduleInput, ScheduleItem, ScheduleType } from '../../api/types'
import { Chip, Field, FormDialog, PageHead, QueryView, text } from '../../components/ui'
import { addDays, daysBetween, fromLocalInput, shortDate, startOfWeek, toDate, today, toLocalInput, toTime, weekdayDate } from '../../lib/format'
import { scheduleTypes } from './scheduleTypes'

type View = 'day' | 'week'

export function SchedulePage() {
  const [view, setView] = useState<View>('week')
  const [date, setDate] = useState(today())
  const [editing, setEditing] = useState<{ item?: ScheduleItem; date: string } | null>(null)
  const length = view === 'week' ? 7 : 1
  const from = view === 'week' ? startOfWeek(date) : date
  const to = addDays(from, length - 1)
  const schedule = useSchedule(from, to)
  return (
    <>
      <PageHead title="Lịch học" note={view === 'week' ? `Tuần ${shortDate(from)} đến ${shortDate(to)}` : weekdayDate(date)}>
        <div className="tabs" role="group" aria-label="Kiểu xem">
          <button aria-pressed={view === 'day'} onClick={() => setView('day')}>Ngày</button>
          <button aria-pressed={view === 'week'} onClick={() => setView('week')}>Tuần</button>
        </div>
        <div className="row">
          <button className="icon-btn" aria-label={view === 'week' ? 'Tuần trước' : 'Ngày trước'} onClick={() => setDate(addDays(date, -length))}><IconChevronLeft size={20} aria-hidden /></button>
          <button className="btn" onClick={() => setDate(today())}>Hôm nay</button>
          <button className="icon-btn" aria-label={view === 'week' ? 'Tuần sau' : 'Ngày sau'} onClick={() => setDate(addDays(date, length))}><IconChevronRight size={20} aria-hidden /></button>
        </div>
        <button className="btn primary" onClick={() => setEditing({ date: view === 'day' ? date : today() })}><IconPlus size={18} aria-hidden />Thêm lịch</button>
      </PageHead>
      <QueryView query={schedule}>
        {(items) => (
          <div className="card days">
            {Array.from({ length }, (_, i) => addDays(from, i)).map((day) => (
              <Day
                key={day}
                day={day}
                items={items.filter((i) => toDate(i.startsAt) <= day && toDate(i.endsAt ?? i.startsAt) >= day)}
                onEdit={(item) => setEditing({ item, date: day })}
              />
            ))}
          </div>
        )}
      </QueryView>
      {editing && <ScheduleDialog item={editing.item} date={editing.date} onClose={() => setEditing(null)} />}
    </>
  )
}

function Day({ day, items, onEdit }: { day: string; items: ScheduleItem[]; onEdit: (item: ScheduleItem) => void }) {
  const isToday = day === today()
  const [weekday, date] = weekdayDate(day).split(', ')
  return (
    <section className={isToday ? 'day is-today' : 'day'}>
      <h2>
        <span className="day-name">{isToday ? <>{weekday}<span className="sr-only"> (hôm nay)</span></> : weekday}</span>
        <span className="sr-only">, </span>
        <span className="day-date num">{date}</span>
        {isToday && <span className="day-now" aria-hidden>Hôm nay</span>}
      </h2>
      {items.length === 0 ? <p className="muted day-free">Không có lịch</p> : (
        <ul className="list">
          {items.map((item) => {
            const type = scheduleTypes[item.type]
            return (
              <li key={item.id}>
                <span className="num strong">{toTime(item.startsAt)}</span>
                <div className="grow">
                  {item.title}
                  <div className="muted small row wrap">
                    {item.endsAt && <span>Đến {toTime(item.endsAt)}{daysBetween(toDate(item.startsAt), toDate(item.endsAt)) > 0 && ` ${shortDate(toDate(item.endsAt))}`}</span>}
                    {item.location && <span>{item.location}</span>}
                    {item.reminderDays.length > 0 && <span className="row"><IconBell size={14} aria-hidden />Nhắc trước {item.reminderDays.join(' và ')} ngày</span>}
                  </div>
                </div>
                <Chip tone={type.tone}>{type.label}</Chip>
                {item.applicationId
                  ? <Link className="icon-btn" to={`/xin-viec/${item.applicationId}`} aria-label={`Mở đơn của: ${item.title}`}><IconChevronRight size={18} aria-hidden /></Link>
                  : <button className="icon-btn" aria-label={`Sửa lịch: ${item.title}`} onClick={() => onEdit(item)}><IconPencil size={18} aria-hidden /></button>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function ScheduleDialog({ item, date, onClose }: { item: ScheduleItem | undefined; date: string; onClose: () => void }) {
  const [type, setType] = useState<ScheduleType>(item?.type ?? 'Class')
  const [days, setDays] = useState(item?.reminderDays ?? scheduleTypes[type].reminderDays)
  const save = useWrite((body: ScheduleInput) => (item ? api.put(`/api/schedule/${item.id}`, body) : api.post('/api/schedule', body)))
  const remove = useWrite((id: string) => api.delete(`/api/schedule/${id}`))

  function submit(f: FormData) {
    const endsAt = text(f, 'endsAt')
    return save.mutateAsync({
      title: text(f, 'title') ?? '',
      type,
      startsAt: fromLocalInput(text(f, 'startsAt') ?? ''),
      endsAt: endsAt && fromLocalInput(endsAt),
      location: text(f, 'location'),
      reminderDays: days,
    })
  }

  return (
    <FormDialog title={item ? 'Sửa lịch' : 'Thêm lịch'} onClose={onClose} onSubmit={submit} onDelete={item && (() => remove.mutateAsync(item.id))}>
      <Field label="Tên"><input name="title" defaultValue={item?.title} maxLength={200} placeholder="Nộp bài SWP391" required /></Field>
      <div className="field-row">
        <Field label="Loại">
          <select
            value={type}
            onChange={(e) => {
              const next = e.target.value as ScheduleType
              setType(next)
              setDays(scheduleTypes[next].reminderDays)
            }}
          >
            {Object.entries(scheduleTypes).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Địa điểm"><input name="location" defaultValue={item?.location ?? ''} maxLength={200} /></Field>
      </div>
      <div className="field-row">
        <Field label="Bắt đầu"><input name="startsAt" type="datetime-local" defaultValue={item ? toLocalInput(item.startsAt) : `${date}T07:30`} required /></Field>
        <Field label="Kết thúc (không bắt buộc)"><input name="endsAt" type="datetime-local" defaultValue={item?.endsAt ? toLocalInput(item.endsAt) : ''} /></Field>
      </div>
      <div className="row wrap" role="group" aria-label="Nhắc lịch">
        {[1, 2].map((d) => (
          <label className="check" key={d}>
            <input type="checkbox" checked={days.includes(d)} onChange={(e) => setDays(e.target.checked ? [...days, d].sort() : days.filter((x) => x !== d))} />
            Nhắc trước {d} ngày
          </label>
        ))}
      </div>
    </FormDialog>
  )
}
