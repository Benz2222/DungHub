import { IconPlus } from '@tabler/icons-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useApplications } from '../../api/hooks'
import type { ApplicationStatus, ApplicationSummary } from '../../api/types'
import { Empty, PageHead, QueryView } from '../../components/ui'
import { relativeDay, shortDate, toTime } from '../../lib/format'
import { ApplicationDialog } from './ApplicationDialog'
import { JobTabs } from './JobTabs'
import { statuses } from './statuses'

const lanes: ApplicationStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']

export function JobsPage() {
  const applications = useApplications()
  const [adding, setAdding] = useState(false)
  const [showWithdrawn, setShowWithdrawn] = useState(false)
  return (
    <>
      <PageHead title="Xin việc">
        <JobTabs />
        <button className="btn primary" onClick={() => setAdding(true)}><IconPlus size={18} aria-hidden />Thêm đơn</button>
      </PageHead>
      <QueryView query={applications}>
        {(items) => {
          if (items.length === 0) {
            return (
              <Empty title="Chưa có đơn nào">
                <p className="muted">Thấy tin tuyển dụng hợp thì lưu lại ngay, kể cả khi chưa nộp.</p>
                <button className="btn primary" onClick={() => setAdding(true)}>Thêm đơn đầu tiên</button>
              </Empty>
            )
          }
          const withdrawn = items.filter((a) => a.status === 'Withdrawn')
          return (
            <div className="stack">
              <div className="board">
                {lanes.map((s) => <Lane key={s} status={s} items={items.filter((a) => a.status === s)} />)}
              </div>
              {withdrawn.length > 0 && (
                <div>
                  <div className="page-head"><button className="btn" aria-expanded={showWithdrawn} onClick={() => setShowWithdrawn(!showWithdrawn)}>{showWithdrawn ? 'Ẩn' : 'Hiện'} đơn đã rút ({withdrawn.length})</button></div>
                  {showWithdrawn && <Lane status="Withdrawn" items={withdrawn} />}
                </div>
              )}
            </div>
          )
        }}
      </QueryView>
      {adding && <ApplicationDialog onClose={() => setAdding(false)} />}
    </>
  )
}

function Lane({ status, items }: { status: ApplicationStatus; items: ApplicationSummary[] }) {
  const { label, tone } = statuses[status]
  return (
    <section className="lane" data-tone={tone}>
      <h2>{label}<span className="num">{items.length}</span></h2>
      {items.length === 0 && <p className="small">Chưa có</p>}
      {items.map((a) => (
        <Link key={a.id} to={`/xin-viec/${a.id}`}>
          <strong>{a.company}</strong>
          <span className="muted small">{a.position}</span>
          {a.status === 'Interview' && a.interviewAt
            ? <span className="small strong">{relativeDay(a.interviewAt)}, {toTime(a.interviewAt)}</span>
            : a.appliedOn && <span className="muted small">Nộp {shortDate(a.appliedOn)}</span>}
          {a.latestScore !== null && <span className="small">Hợp JD {a.latestScore}/100</span>}
        </Link>
      ))}
    </section>
  )
}
