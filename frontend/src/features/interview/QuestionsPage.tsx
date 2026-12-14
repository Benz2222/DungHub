import { IconMessage, IconPencil, IconPlus } from '@tabler/icons-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../../api/client'
import { useInterviews, useQuestions, useSession, useWrite } from '../../api/hooks'
import type { InterviewSession, Question } from '../../api/types'
import { Chip, Empty, Field, FormDialog, Note, PageHead, QueryView, text } from '../../components/ui'
import { fullDate, toDate } from '../../lib/format'
import { JobTabs } from '../jobs/JobTabs'

export function QuestionsPage() {
  const questions = useQuestions()
  const [editing, setEditing] = useState<Question | 'new' | null>(null)
  return (
    <>
      <PageHead title="Xin việc">
        <JobTabs />
        <button className="btn primary" onClick={() => setEditing('new')}><IconPlus size={18} aria-hidden />Thêm câu hỏi</button>
      </PageHead>
      <div className="two-col">
        <QueryView query={questions}>
          {(items) => items.length === 0 ? (
            <Empty title="Ngân hàng câu hỏi còn trống"><p className="muted">Ghi lại câu hỏi gặp khi phỏng vấn cùng câu trả lời của bạn để ôn lại.</p></Empty>
          ) : (
            <div className="stack">
              {[...new Set(items.map((q) => q.topic))].map((topic) => (
                <section className="card" key={topic}>
                  <h2>{topic}</h2>
                  <ul className="list">
                    {items.filter((q) => q.topic === topic).map((q) => (
                      <li key={q.id}>
                        <details className="grow">
                          <summary className="check">{q.question}</summary>
                          <p className="prose muted">{q.myAnswer ?? 'Chưa viết câu trả lời.'}</p>
                        </details>
                        <button className="icon-btn" aria-label={`Sửa câu hỏi: ${q.question}`} onClick={() => setEditing(q)}><IconPencil size={18} aria-hidden /></button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </QueryView>
        <Interviews />
      </div>
      {editing && (
        <QuestionDialog
          question={editing === 'new' ? undefined : editing}
          topics={[...new Set((questions.data ?? []).map((q) => q.topic))]}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

function Interviews() {
  const navigate = useNavigate()
  const sessions = useInterviews()
  const aiOff = useSession().data?.aiProvider === 'None'
  const start = useWrite(() => api.post<InterviewSession>('/api/interview/sessions', { applicationId: null }))
  return (
    <section className="card">
      <h2>Phỏng vấn thử</h2>
      <div className="stack">
        <p className="muted">5 câu, gồm tối đa 2 câu từ ngân hàng của bạn. Muốn bám theo JD thì bắt đầu từ trang của đơn đó.</p>
        {aiOff && <Note tone="blue">AI đang tắt nên chưa phỏng vấn thử được.</Note>}
        {start.isError && <Note tone="red">{start.error.message}</Note>}
        <button className="btn" disabled={aiOff || start.isPending} onClick={() => start.mutate(undefined, { onSuccess: (s) => void navigate(`/xin-viec/phong-van/${s.id}`) })}>
          <IconMessage size={18} aria-hidden />{start.isPending ? 'Đang soạn câu hỏi' : 'Bắt đầu buổi mới'}
        </button>
        <QueryView query={sessions}>
          {(items) => items.length === 0 ? <p className="muted">Chưa có buổi nào.</p> : (
            <ul className="list">
              {items.map((s) => (
                <li key={s.id}>
                  <div className="grow">
                    <Link to={`/xin-viec/phong-van/${s.id}`}>{s.title}</Link>
                    <div className="muted small">{fullDate(toDate(s.startedAt))}{s.averageScore !== null && `, trung bình ${s.averageScore}/100`}</div>
                  </div>
                  {s.finishedAt ? <Chip tone="green">Đã xong</Chip> : <Chip tone="yellow">Đang làm</Chip>}
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </div>
    </section>
  )
}

function QuestionDialog({ question, topics, onClose }: { question: Question | undefined; topics: string[]; onClose: () => void }) {
  const save = useWrite((body: object) => (question ? api.put(`/api/interview/questions/${question.id}`, body) : api.post('/api/interview/questions', body)))
  const remove = useWrite((id: string) => api.delete(`/api/interview/questions/${id}`))
  return (
    <FormDialog
      title={question ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}
      onClose={onClose}
      onSubmit={(f) => save.mutateAsync({ topic: text(f, 'topic'), question: text(f, 'question'), myAnswer: text(f, 'myAnswer') })}
      onDelete={question && (() => remove.mutateAsync(question.id))}
    >
      <Field label="Chủ đề">
        <input name="topic" defaultValue={question?.topic} maxLength={80} list="topics" placeholder="C#, Database" required />
        <datalist id="topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
      </Field>
      <Field label="Câu hỏi"><textarea name="question" defaultValue={question?.question} maxLength={1000} style={{ minHeight: 72 }} required /></Field>
      <Field label="Câu trả lời của bạn"><textarea name="myAnswer" defaultValue={question?.myAnswer ?? ''} maxLength={10000} /></Field>
    </FormDialog>
  )
}
