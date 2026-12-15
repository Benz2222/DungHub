import { IconCertificate, IconChevronRight, IconPencil, IconPlus } from '@tabler/icons-react'
import { useState, type CSSProperties } from 'react'
import { api } from '../../api/client'
import { useRoadmap, useWrite } from '../../api/hooks'
import type { Certificate, Roadmap, RoadmapPhase, RoadmapTask } from '../../api/types'
import { Bar, Chip, Empty, Field, FormDialog, PageHead, QueryView, text } from '../../components/ui'
import { fullDate, shortDate, today } from '../../lib/format'
import { TaskCheck } from './TaskCheck'
import { WeekRuler } from './WeekRuler'

type Editing = { kind: 'task'; phaseId: string; task?: RoadmapTask } | { kind: 'certificate'; certificate?: Certificate } | null

export function RoadmapPage() {
  const roadmap = useRoadmap()
  const [editing, setEditing] = useState<Editing>(null)
  const close = () => setEditing(null)
  return (
    <>
      <PageHead title="Lộ trình 12 tuần" note="Tick việc đã xong, mỗi tuần một chút." />
      <QueryView query={roadmap}>
        {(data) => (
          <div className="stack">
            <WeekRuler phases={data.phases} today={today()} />
            {data.phases.map((phase) => (
              <Phase key={phase.id} phase={phase} onEdit={(task) => setEditing({ kind: 'task', phaseId: phase.id, task })} />
            ))}
            <Certificates
              items={data.certificates}
              onEdit={(certificate) => setEditing({ kind: 'certificate', certificate })}
            />
            {editing?.kind === 'task' && <TaskDialog phases={data.phases} phaseId={editing.phaseId} task={editing.task} onClose={close} />}
            {editing?.kind === 'certificate' && <CertificateDialog roadmap={data} certificate={editing.certificate} onClose={close} />}
          </div>
        )}
      </QueryView>
    </>
  )
}

function Phase({ phase, onEdit }: { phase: RoadmapPhase; onEdit: (task?: RoadmapTask) => void }) {
  const finished = phase.totalCount > 0 && phase.completedCount === phase.totalCount
  return (
    <details className="card phase" open={phase.isCurrent}>
      <summary>
        <span className="ring" style={{ '--percent': phase.percent } as CSSProperties} aria-hidden><IconChevronRight size={18} /></span>
        <h2 className="grow">{phase.title}</h2>
        {finished ? <Chip tone="green">Đã xong</Chip> : phase.isCurrent && <Chip tone="purple">Đang học</Chip>}
        <span className="muted small num">{shortDate(phase.startDate)} đến {shortDate(phase.endDate)}</span>
        <span className="strong num">{phase.completedCount}/{phase.totalCount} ({phase.percent}%)</span>
      </summary>
      <Bar percent={phase.percent} tone="purple" label={`Tiến độ ${phase.title}`} />
      <ul className="list">
        {phase.tasks.map((task) => (
          <li key={task.id}>
            <TaskCheck task={task} />
            <button className="icon-btn" aria-label={`Sửa việc: ${task.title}`} onClick={() => onEdit(task)}><IconPencil size={18} aria-hidden /></button>
          </li>
        ))}
      </ul>
      <button className="btn" onClick={() => onEdit()}><IconPlus size={18} aria-hidden />Thêm việc</button>
    </details>
  )
}

function TaskDialog({ phases, phaseId, task, onClose }: { phases: RoadmapPhase[]; phaseId: string; task: RoadmapTask | undefined; onClose: () => void }) {
  const save = useWrite((body: object) => (task ? api.put(`/api/roadmap/tasks/${task.id}`, body) : api.post('/api/roadmap/tasks', body)))
  const remove = useWrite((id: string) => api.delete(`/api/roadmap/tasks/${id}`))
  return (
    <FormDialog
      title={task ? 'Sửa việc' : 'Thêm việc'}
      onClose={onClose}
      onSubmit={(f) => save.mutateAsync({ title: text(f, 'title'), link: text(f, 'link'), phaseId: text(f, 'phaseId') })}
      onDelete={task && (() => remove.mutateAsync(task.id))}
    >
      <Field label="Việc cần làm"><input name="title" defaultValue={task?.title} maxLength={300} required /></Field>
      <Field label="Link (không bắt buộc)"><input name="link" type="url" defaultValue={task?.link ?? ''} maxLength={500} placeholder="https://" /></Field>
      <Field label="Giai đoạn">
        <select name="phaseId" defaultValue={phaseId}>
          {phases.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </Field>
    </FormDialog>
  )
}

function Certificates({ items, onEdit }: { items: Certificate[]; onEdit: (certificate?: Certificate) => void }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>Chứng chỉ</h2>
        <button className="btn" onClick={() => onEdit()}><IconPlus size={18} aria-hidden />Thêm chứng chỉ</button>
      </div>
      {items.length === 0 ? (
        <Empty title="Chưa lưu chứng chỉ nào"><p className="muted">Thi xong một chứng chỉ thì lưu tên, ngày cấp và link ở đây để đưa vào CV.</p></Empty>
      ) : (
        <ul className="list">
          {items.map((c) => (
            <li key={c.id}>
              <IconCertificate size={20} aria-hidden />
              <div className="grow">
                {c.credentialUrl ? <a className="strong" href={c.credentialUrl} target="_blank" rel="noreferrer">{c.name}</a> : <span className="strong">{c.name}</span>}
                <div className="muted small">{c.issuer}, cấp {fullDate(c.issuedOn)}</div>
              </div>
              <button className="icon-btn" aria-label={`Sửa chứng chỉ ${c.name}`} onClick={() => onEdit(c)}><IconPencil size={18} aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CertificateDialog({ roadmap, certificate, onClose }: { roadmap: Roadmap; certificate: Certificate | undefined; onClose: () => void }) {
  const save = useWrite((body: object) =>
    certificate ? api.put(`/api/roadmap/certificates/${certificate.id}`, body) : api.post('/api/roadmap/certificates', body))
  const remove = useWrite((id: string) => api.delete(`/api/roadmap/certificates/${id}`))
  return (
    <FormDialog
      title={certificate ? 'Sửa chứng chỉ' : 'Thêm chứng chỉ'}
      onClose={onClose}
      onSubmit={(f) => save.mutateAsync({
        name: text(f, 'name'), issuer: text(f, 'issuer'), issuedOn: text(f, 'issuedOn'), credentialUrl: text(f, 'credentialUrl'), taskId: text(f, 'taskId'),
      })}
      onDelete={certificate && (() => remove.mutateAsync(certificate.id))}
    >
      <Field label="Tên chứng chỉ"><input name="name" defaultValue={certificate?.name} maxLength={200} required /></Field>
      <div className="field-row">
        <Field label="Nơi cấp"><input name="issuer" defaultValue={certificate?.issuer} maxLength={200} required /></Field>
        <Field label="Ngày cấp"><input name="issuedOn" type="date" max={today()} defaultValue={certificate?.issuedOn ?? today()} required /></Field>
      </div>
      <Field label="Link xác thực (không bắt buộc)"><input name="credentialUrl" type="url" defaultValue={certificate?.credentialUrl ?? ''} maxLength={500} placeholder="https://" /></Field>
      <Field label="Thuộc việc nào trong lộ trình (không bắt buộc)">
        <select name="taskId" defaultValue={certificate?.taskId ?? ''}>
          <option value="">Không gắn</option>
          {roadmap.phases.map((p) => (
            <optgroup key={p.id} label={p.title}>{p.tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>
          ))}
        </select>
      </Field>
    </FormDialog>
  )
}
