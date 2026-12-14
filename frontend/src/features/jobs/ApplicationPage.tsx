import { IconArrowLeft, IconMessage, IconPencil, IconSparkles } from '@tabler/icons-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../../api/client'
import { useApplication, useSession, useWrite } from '../../api/hooks'
import type { ApplicationDetail, ApplicationStatus, InterviewSession, JdAnalysis } from '../../api/types'
import { Bar, Chip, Empty, Note, PageHead, QueryView } from '../../components/ui'
import { fullDate, toDate, toTime, weekdayDate } from '../../lib/format'
import { ApplicationDialog } from './ApplicationDialog'
import { statuses, statusOrder } from './statuses'

export function ApplicationPage() {
  const { id = '' } = useParams()
  const application = useApplication(id)
  return <QueryView query={application}>{(a) => <Detail a={a} />}</QueryView>
}

function Detail({ a }: { a: ApplicationDetail }) {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const changeStatus = useWrite((status: ApplicationStatus) => api.put(`/api/applications/${a.id}/status`, { status }))
  return (
    <>
      <PageHead title={a.company} note={a.position}>
        <Link className="btn" to="/xin-viec"><IconArrowLeft size={18} aria-hidden />Tất cả đơn</Link>
        <button className="btn" onClick={() => setEditing(true)}><IconPencil size={18} aria-hidden />Sửa đơn</button>
      </PageHead>
      <div className="two-col">
        <div className="stack">
          <Analysis a={a} />
          <section className="card">
            <h2>Mô tả công việc</h2>
            {a.jobDescription
              ? <p className="prose">{a.jobDescription}</p>
              : <Empty title="Chưa dán JD"><button className="btn" onClick={() => setEditing(true)}>Dán JD vào đơn</button></Empty>}
          </section>
        </div>
        <div className="stack">
          <section className="card">
            <h2>Thông tin</h2>
            <label className="field">
              <span>Trạng thái</span>
              <select
                value={changeStatus.isPending ? changeStatus.variables : a.status}
                disabled={changeStatus.isPending}
                onChange={(e) => changeStatus.mutate(e.target.value as ApplicationStatus)}
              >
                {statusOrder.map((s) => <option key={s} value={s}>{statuses[s].label}</option>)}
              </select>
            </label>
            {changeStatus.isError && <Note tone="red">{changeStatus.error.message}</Note>}
            <dl className="facts" style={{ marginTop: 14 }}>
              <dt>Ngày nộp</dt><dd>{a.appliedOn ? fullDate(a.appliedOn) : 'Chưa nộp'}</dd>
              <dt>Phỏng vấn</dt><dd>{a.interviewAt ? `${toTime(a.interviewAt)}, ${weekdayDate(toDate(a.interviewAt))}` : 'Chưa hẹn'}</dd>
              {a.jobUrl && <><dt>Tin tuyển</dt><dd><a href={a.jobUrl} target="_blank" rel="noreferrer">{new URL(a.jobUrl).hostname}</a></dd></>}
            </dl>
            {a.note && <p className="prose" style={{ marginTop: 14 }}>{a.note}</p>}
          </section>
          <section className="card">
            <h2>Lịch sử</h2>
            <ol className="timeline">
              {a.events.map((e) => (
                <li key={e.occurredAt + e.toStatus}>
                  <div>{e.fromStatus ? `${statuses[e.fromStatus].label} sang ${statuses[e.toStatus].label}` : `Tạo đơn, ${statuses[e.toStatus].label.toLowerCase()}`}</div>
                  <div className="muted small">{toTime(e.occurredAt)}, {fullDate(toDate(e.occurredAt))}</div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
      {editing && <ApplicationDialog application={a} onClose={() => setEditing(false)} onDeleted={() => void navigate('/xin-viec')} />}
    </>
  )
}

function Analysis({ a }: { a: ApplicationDetail }) {
  const navigate = useNavigate()
  const aiOff = useSession().data?.aiProvider === 'None'
  const analyze = useWrite(() => api.post<JdAnalysis>(`/api/applications/${a.id}/analyses`, { cvVersionId: null }))
  const interview = useWrite(() => api.post<InterviewSession>('/api/interview/sessions', { applicationId: a.id }))
  const [latest, ...older] = a.analyses
  const busy = analyze.isPending || interview.isPending
  return (
    <section className="card">
      <h2>CV so với JD</h2>
      <div className="stack">
        {latest ? <Result analysis={latest} /> : <p className="muted">{a.jobDescription ? 'Chưa chấm. AI sẽ so CV đang dùng với JD này.' : 'Cần có JD để chấm.'}</p>}
        {older.length > 0 && <p className="muted small">Các lần trước: {older.map((x) => `${x.score} (${x.cvName})`).join(', ')}</p>}
        {aiOff && <Note tone="blue">AI đang tắt. Chọn nhà cung cấp AI trong cấu hình để chấm JD và phỏng vấn thử.</Note>}
        {(analyze.error ?? interview.error) && <Note tone="red">{(analyze.error ?? interview.error)?.message}</Note>}
        <div className="row wrap">
          <button className="btn primary" disabled={busy || aiOff || !a.jobDescription} onClick={() => analyze.mutate(undefined)}>
            <IconSparkles size={18} aria-hidden />{analyze.isPending ? 'Đang chấm' : 'Chấm JD'}
          </button>
          <button className="btn" disabled={busy || aiOff} onClick={() => interview.mutate(undefined, { onSuccess: (s) => void navigate(`/xin-viec/phong-van/${s.id}`) })}>
            <IconMessage size={18} aria-hidden />{interview.isPending ? 'Đang soạn câu hỏi' : 'Phỏng vấn thử'}
          </button>
        </div>
      </div>
    </section>
  )
}

function Result({ analysis: x }: { analysis: JdAnalysis }) {
  const tone = x.score >= 70 ? 'green' : x.score >= 40 ? 'yellow' : 'red'
  return (
    <div className="stack">
      <div>
        <div className="row between"><span>Độ phù hợp</span><span className="big num">{x.score}/100</span></div>
        <Bar percent={x.score} tone={tone} label="Độ phù hợp của CV với JD" />
      </div>
      {x.matchedSkills.length > 0 && <div><h3>Đã có</h3><div className="chips">{x.matchedSkills.map((s) => <Chip key={s} tone="green">{s}</Chip>)}</div></div>}
      {x.missingSkills.length > 0 && <div><h3>Còn thiếu</h3><div className="chips">{x.missingSkills.map((s) => <Chip key={s} tone="red">{s}</Chip>)}</div></div>}
      {x.suggestions.length > 0 && <div><h3>Gợi ý sửa CV</h3><ul className="list">{x.suggestions.map((s) => <li key={s}><span className="grow">{s}</span></li>)}</ul></div>}
      <p className="muted small">
        {x.provider === 'Demo' ? 'Kết quả mô phỏng, không phải AI thật. ' : `Chấm bằng ${x.model}. `}
        Dùng {x.cvName}, {fullDate(toDate(x.createdAt))}.
      </p>
    </div>
  )
}
