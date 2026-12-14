import { IconArrowLeft } from '@tabler/icons-react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../../api/client'
import { useInterview, useSession, useWrite } from '../../api/hooks'
import type { InterviewAnswer, InterviewSession } from '../../api/types'
import { Chip, Field, Note, PageHead, QueryView, SubmitButton, text } from '../../components/ui'

export function InterviewPage() {
  const { id = '' } = useParams()
  return <QueryView query={useInterview(id)}>{(s) => <Session session={s} />}</QueryView>
}

function Session({ session: s }: { session: InterviewSession }) {
  const navigate = useNavigate()
  const demo = useSession().data?.aiProvider === 'Demo'
  const finish = useWrite(() => api.post(`/api/interview/sessions/${s.id}/finish`))
  const remove = useWrite(() => api.delete(`/api/interview/sessions/${s.id}`))
  const answered = s.answers.filter((a) => a.score !== null).length
  return (
    <>
      <PageHead title="Phỏng vấn thử" note={`${s.title}. Đã trả lời ${answered}/${s.answers.length} câu`}>
        <Link className="btn" to={s.applicationId ? `/xin-viec/${s.applicationId}` : '/xin-viec/cau-hoi'}><IconArrowLeft size={18} aria-hidden />Quay lại</Link>
        {s.finishedAt
          ? <button className="btn" disabled={remove.isPending} onClick={() => remove.mutate(undefined, { onSuccess: () => void navigate('/xin-viec/cau-hoi') })}>Xóa buổi này</button>
          : <button className="btn primary" disabled={finish.isPending} onClick={() => finish.mutate(undefined)}>Kết thúc buổi</button>}
      </PageHead>
      <div className="stack">
        {demo && <Note tone="blue">Câu hỏi và điểm ở đây là mô phỏng, không phải AI thật.</Note>}
        {s.summary && <section className="card"><h2>Tổng kết</h2><p>{s.summary}</p></section>}
        {(finish.error ?? remove.error) && <Note tone="red">{(finish.error ?? remove.error)?.message}</Note>}
        <ol className="stack">
          {s.answers.map((a, i) => <li key={a.id}><Answer sessionId={s.id} answer={a} number={i + 1} closed={s.finishedAt !== null} /></li>)}
        </ol>
      </div>
    </>
  )
}

function Answer({ sessionId, answer: a, number, closed }: { sessionId: string; answer: InterviewAnswer; number: number; closed: boolean }) {
  const grade = useWrite((answer: string) => api.put(`/api/interview/sessions/${sessionId}/answers/${a.id}`, { answer }))
  return (
    <section className="card">
      <div className="card-head">
        <h2>Câu {number}. {a.questionText}</h2>
        {a.score !== null && <Chip tone={a.score >= 70 ? 'green' : a.score >= 40 ? 'yellow' : 'red'}>{a.score}/100</Chip>}
      </div>
      {closed ? (
        <p className="prose">{a.answer ?? 'Không trả lời.'}</p>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const answer = text(new FormData(e.currentTarget), 'answer')
            if (answer) grade.mutate(answer)
          }}
        >
          <Field label="Câu trả lời"><textarea name="answer" defaultValue={a.answer ?? ''} maxLength={5000} required /></Field>
          {grade.isError && <Note tone="red">{grade.error.message}</Note>}
          <div><SubmitButton busy={grade.isPending}>{grade.isPending ? 'Đang chấm' : a.score === null ? 'Chấm câu này' : 'Chấm lại'}</SubmitButton></div>
        </form>
      )}
      {a.feedback && <div style={{ marginTop: 14 }}><h3>Góp ý</h3><p className="prose">{a.feedback}</p></div>}
    </section>
  )
}
