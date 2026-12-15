import { IconBell, IconBrandGithub, IconBriefcase, IconFlame, IconMap, IconRefresh, IconWallet, IconX } from '@tabler/icons-react'
import { Link } from 'react-router'
import { api } from '../../api/client'
import { useSession, useToday, useWrite } from '../../api/hooks'
import type { Coding, DueReminder, RoadmapPhase, ScheduleItem, Today } from '../../api/types'
import { Waves } from '../../components/Sea'
import { Chip, Empty, Note, PageHead, QueryView } from '../../components/ui'
import { daysBetween, relativeDay, shortMoney, toDate, today as todayDate, toTime, weekdayDate } from '../../lib/format'
import { ConfirmEmail } from '../auth/ConfirmEmail'
import { TaskCheck } from '../roadmap/TaskCheck'
import { WeekRuler } from '../roadmap/WeekRuler'
import { scheduleTypes } from '../schedule/scheduleTypes'

export function TodayPage() {
  const today = useToday()
  const session = useSession()
  return (
    <>
      <PageHead title={`Chào ${session.data?.displayName ?? ''}`} note={`Hôm nay ${weekdayDate(today.data?.date ?? todayDate())}`} />
      <QueryView query={today}>
        {(data) => (
          <div className="stack">
            {session.data?.needsEmailConfirmation && <ConfirmEmail email={session.data.email} />}
            {data.reminders.length > 0 && <Reminders items={data.reminders} />}
            <Stats data={data} />
            <div className="two-col">
              <Tasks phases={data.phases} />
              <div className="stack">
                <Upcoming items={data.upcoming} today={data.date} />
                {usesCoding(data.coding) && <CodingCard coding={data.coding} />}
              </div>
            </div>
            <WeekRuler phases={data.phases} today={data.date} />
          </div>
        )}
      </QueryView>
    </>
  )
}

function Reminders({ items }: { items: DueReminder[] }) {
  const dismiss = useWrite((id: string) => api.post(`/api/schedule/${id}/dismiss-reminders`))
  return (
    <section className="card">
      <h2>Nhắc lịch</h2>
      <ul className="list">
        {items.map((r) => (
          <li key={r.scheduleItemId}>
            <IconBell size={20} aria-hidden />
            <span className="grow">
              {r.title}
              <span className="muted"> {relativeDay(r.startsAt)}, {toTime(r.startsAt)}</span>
            </span>
            {r.isPast && <Chip tone="red">Đã qua</Chip>}
            <button className="icon-btn" aria-label={`Tắt nhắc ${r.title}`} disabled={dismiss.isPending} onClick={() => dismiss.mutate(r.scheduleItemId)}>
              <IconX size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Stats({ data }: { data: Today }) {
  const current = data.phases.find((p) => p.isCurrent)
  const { spending } = data
  const tone = spending.alert === 'Over' ? 'red' : 'yellow'
  return (
    <div className="stats">
      <Link className="stat" data-tone="purple" to="/lo-trinh">
        <Level percent={current?.percent ?? 0} />
        <IconMap size={24} aria-hidden />
        <span className="big num">{current ? `${current.completedCount}/${current.totalCount}` : '0'}</span>
        <span>{current?.title.split(':')[0] ?? 'Lộ trình'}, việc đã xong</span>
      </Link>
      <Link className="stat" data-tone="orange" to="/xin-viec">
        <Level percent={0} />
        <IconBriefcase size={24} aria-hidden />
        <span className="big num">{data.waitingApplications}</span>
        <span>Đơn đang chờ</span>
      </Link>
      <Link className="stat" data-tone={tone} to="/vi">
        <Level percent={spending.percent ?? 0} />
        <IconWallet size={24} aria-hidden />
        <span className="big num">{shortMoney(spending.spent)}</span>
        <span>
          {spending.alert === 'Over' ? 'Đã chi, vượt ngân sách' : spending.percent === null ? 'Đã chi tháng này' : `Đã chi, ${spending.percent}% ngân sách`}
        </span>
      </Link>
    </div>
  )
}

/** The water in a tile stands as high as the percentage it shows. */
function Level({ percent }: { percent: number }) {
  return <i className="level" style={{ height: `${12 + Math.min(100, percent) * 0.88}%` }} aria-hidden><Waves layer="front" /></i>
}

function Tasks({ phases }: { phases: RoadmapPhase[] }) {
  const current = phases.find((p) => p.isCurrent)
  const parallel = phases.find((p) => p.isParallel)
  const open = current?.tasks.filter((t) => t.completedAt === null) ?? []
  const alongside = parallel?.tasks.filter((t) => t.completedAt === null) ?? []
  return (
    <section className="card">
      <h2>Nên làm hôm nay</h2>
      {!current ? (
        <Empty title="Chưa có lộ trình"><Link to="/lo-trinh">Tạo giai đoạn đầu tiên</Link></Empty>
      ) : current.tasks.length === 0 ? (
        <Empty title="Giai đoạn này chưa có việc nào"><Link to="/lo-trinh">Thêm việc cần làm</Link></Empty>
      ) : open.length === 0 ? (
        <Empty title="Giai đoạn này đã xong hết việc"><Link to="/lo-trinh">Xem giai đoạn tiếp theo</Link></Empty>
      ) : (
        <ul className="list">{open.map((t) => <li key={t.id}><TaskCheck task={t} /></li>)}</ul>
      )}
      {alongside.length > 0 && (
        <details>
          <summary className="check muted">Làm đều mỗi tuần ({alongside.length})</summary>
          <ul className="list">{alongside.map((t) => <li key={t.id}><TaskCheck task={t} /></li>)}</ul>
        </details>
      )}
    </section>
  )
}

function Upcoming({ items, today }: { items: ScheduleItem[]; today: string }) {
  return (
    <section className="card">
      <h2>Sắp tới</h2>
      {items.length === 0 ? (
        <Empty title="Hai tuần tới chưa có lịch"><Link to="/lich-hoc">Thêm lịch học hoặc deadline</Link></Empty>
      ) : (
        <ul className="list">
          {items.map((item) => {
            const soon = daysBetween(today, toDate(item.startsAt)) <= 1
            return (
              <li key={item.id}>
                <div className="grow">
                  {item.applicationId ? <Link to={`/xin-viec/${item.applicationId}`}>{item.title}</Link> : item.title}
                  <div className="muted small">{scheduleTypes[item.type].label}</div>
                </div>
                <Chip tone={soon && item.type !== 'Class' ? 'red' : scheduleTypes[item.type].tone}>{relativeDay(item.startsAt, today)}, {toTime(item.startsAt)}</Chip>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/**
 * Not everybody practises on GitHub or LeetCode, so the card shows only for someone who gave a GitHub name
 * in Tài khoản, or who already ticked LeetCode.
 */
export const usesCoding = (coding: Coding) =>
  coding.gitHubConfigured || coding.commitsThisWeek > 0 || coding.leetcodeDoneToday || coding.leetcodeStreak > 0

function CodingCard({ coding }: { coding: Coding }) {
  const leetcode = useWrite((done: boolean) => api.put('/api/coding/leetcode/today', { done }))
  const sync = useWrite(() => api.post('/api/coding/sync'))
  const done = leetcode.isPending ? leetcode.variables : coding.leetcodeDoneToday
  return (
    <section className="card">
      <h2>Luyện code</h2>
      <ul className="list">
        <li>
          <IconBrandGithub size={20} aria-hidden />
          {coding.gitHubConfigured || coding.commitsThisWeek > 0 ? (
            <>
              <span className="grow"><span className="strong num">{coding.commitsThisWeek}</span> commit tuần này</span>
              {coding.gitHubConfigured && (
                <button className="icon-btn" aria-label="Lấy lại số commit từ GitHub" disabled={sync.isPending} onClick={() => sync.mutate(undefined)}><IconRefresh size={18} aria-hidden /></button>
              )}
            </>
          ) : (
            <span className="grow muted">Nhập tên GitHub trong mục Tài khoản để đếm commit</span>
          )}
        </li>
        <li>
          <IconFlame size={20} aria-hidden />
          <span className="grow">LeetCode <span className="strong num">{coding.leetcodeStreak}</span> ngày liên tục</span>
          <label className="check"><input type="checkbox" checked={done} disabled={leetcode.isPending} onChange={(e) => leetcode.mutate(e.target.checked)} />Hôm nay</label>
        </li>
      </ul>
      {(sync.error ?? leetcode.error) && <Note tone="red">{(sync.error ?? leetcode.error)?.message}</Note>}
    </section>
  )
}
