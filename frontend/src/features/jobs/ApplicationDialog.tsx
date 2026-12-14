import { api } from '../../api/client'
import { useWrite } from '../../api/hooks'
import type { ApplicationDetail, ApplicationInput, ApplicationStatus } from '../../api/types'
import { Field, FormDialog, text } from '../../components/ui'
import { fromLocalInput, toLocalInput } from '../../lib/format'
import { statuses, statusOrder } from './statuses'

interface Props { application?: ApplicationDetail; onClose: () => void; onDeleted?: () => void }

export function ApplicationDialog({ application: a, onClose, onDeleted }: Props) {
  const save = useWrite((body: ApplicationInput) => (a ? api.put(`/api/applications/${a.id}`, body) : api.post('/api/applications', body)))
  const remove = useWrite((id: string) => api.delete(`/api/applications/${id}`))

  function submit(f: FormData) {
    const interviewAt = text(f, 'interviewAt')
    return save.mutateAsync({
      company: text(f, 'company') ?? '',
      position: text(f, 'position') ?? '',
      status: text(f, 'status') as ApplicationStatus,
      jobUrl: text(f, 'jobUrl'),
      jobDescription: text(f, 'jobDescription'),
      appliedOn: text(f, 'appliedOn'),
      interviewAt: interviewAt && fromLocalInput(interviewAt),
      note: text(f, 'note'),
    })
  }

  return (
    <FormDialog
      title={a ? 'Sửa đơn' : 'Thêm đơn'}
      onClose={onClose}
      onSubmit={submit}
      onDelete={a && (async () => {
        await remove.mutateAsync(a.id)
        onDeleted?.()
      })}
    >
      <div className="field-row">
        <Field label="Công ty"><input name="company" defaultValue={a?.company} maxLength={200} required /></Field>
        <Field label="Vị trí"><input name="position" defaultValue={a?.position} maxLength={200} required /></Field>
      </div>
      <div className="field-row">
        <Field label="Trạng thái">
          <select name="status" defaultValue={a?.status ?? 'Saved'}>
            {statusOrder.map((s) => <option key={s} value={s}>{statuses[s].label}</option>)}
          </select>
        </Field>
        <Field label="Ngày nộp"><input name="appliedOn" type="date" defaultValue={a?.appliedOn ?? ''} /></Field>
      </div>
      <Field label="Giờ phỏng vấn" hint="Tự hiện trong Lịch học và nhắc trước 1 và 2 ngày.">
        <input name="interviewAt" type="datetime-local" defaultValue={a?.interviewAt ? toLocalInput(a.interviewAt) : ''} />
      </Field>
      <Field label="Link tin tuyển dụng"><input name="jobUrl" type="url" defaultValue={a?.jobUrl ?? ''} maxLength={1000} placeholder="https://" /></Field>
      <Field label="Mô tả công việc (JD)" hint="Dán nguyên văn để AI chấm so với CV."><textarea name="jobDescription" defaultValue={a?.jobDescription ?? ''} maxLength={30000} /></Field>
      <Field label="Ghi chú"><textarea name="note" defaultValue={a?.note ?? ''} maxLength={5000} style={{ minHeight: 72 }} /></Field>
    </FormDialog>
  )
}
