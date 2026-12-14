import { IconPencil, IconPlus } from '@tabler/icons-react'
import { useState } from 'react'
import { api } from '../../api/client'
import { useCvs, useWrite } from '../../api/hooks'
import type { CvVersion } from '../../api/types'
import { Chip, Empty, Field, FormDialog, PageHead, QueryView, text } from '../../components/ui'
import { fullDate, toDate } from '../../lib/format'
import { JobTabs } from './JobTabs'

export function CvsPage() {
  const cvs = useCvs()
  const [editing, setEditing] = useState<CvVersion | 'new' | null>(null)
  return (
    <>
      <PageHead title="Xin việc">
        <JobTabs />
        <button className="btn primary" onClick={() => setEditing('new')}><IconPlus size={18} aria-hidden />Thêm CV</button>
      </PageHead>
      <QueryView query={cvs}>
        {(items) => items.length === 0 ? (
          <Empty title="Chưa có CV nào">
            <p className="muted">Dán nội dung CV dạng chữ. AI dùng bản này để so với JD.</p>
            <button className="btn primary" onClick={() => setEditing('new')}>Thêm CV đầu tiên</button>
          </Empty>
        ) : (
          <section className="card">
            <ul className="list">
              {items.map((cv) => (
                <li key={cv.id}>
                  <div className="grow">
                    <span className="strong">{cv.name}</span>
                    <div className="muted small">Sửa {fullDate(toDate(cv.updatedAt))}, {cv.contentText.length} ký tự</div>
                  </div>
                  {cv.isCurrent && <Chip tone="green">Đang dùng</Chip>}
                  <button className="icon-btn" aria-label={`Sửa ${cv.name}`} onClick={() => setEditing(cv)}><IconPencil size={18} aria-hidden /></button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </QueryView>
      {editing && <CvDialog cv={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function CvDialog({ cv, onClose }: { cv: CvVersion | undefined; onClose: () => void }) {
  const save = useWrite((body: object) => (cv ? api.put(`/api/cvs/${cv.id}`, body) : api.post('/api/cvs', body)))
  const remove = useWrite((id: string) => api.delete(`/api/cvs/${id}`))
  return (
    <FormDialog
      title={cv ? 'Sửa CV' : 'Thêm CV'}
      onClose={onClose}
      onSubmit={(f) => save.mutateAsync({ name: text(f, 'name'), contentText: text(f, 'contentText'), isCurrent: f.has('isCurrent') })}
      onDelete={cv && (() => remove.mutateAsync(cv.id))}
    >
      <Field label="Tên bản CV"><input name="name" defaultValue={cv?.name} maxLength={150} placeholder="Backend .NET, tháng 12" required /></Field>
      <Field label="Nội dung" hint="Số điện thoại và email được che trước khi gửi AI. Tên và địa chỉ thì không, nên bỏ chúng ra khỏi đây.">
        <textarea name="contentText" defaultValue={cv?.contentText} minLength={50} maxLength={30000} style={{ minHeight: 260 }} required />
      </Field>
      <label className="check"><input type="checkbox" name="isCurrent" defaultChecked={cv?.isCurrent ?? true} disabled={cv?.isCurrent} />Dùng bản này để chấm JD</label>
      {cv?.isCurrent && <input type="hidden" name="isCurrent" value="on" />}
    </FormDialog>
  )
}
