import { IconExternalLink } from '@tabler/icons-react'
import { api } from '../../api/client'
import { useWrite } from '../../api/hooks'
import type { RoadmapTask } from '../../api/types'

export function TaskCheck({ task }: { task: RoadmapTask }) {
  const complete = useWrite((completed: boolean) => api.put(`/api/roadmap/tasks/${task.id}/completion`, { completed }))
  // Show the new state right away; it falls back to the server's answer when the request ends.
  const done = complete.isPending ? complete.variables : task.completedAt !== null
  return (
    <>
      <label className={done ? 'check grow done' : 'check grow'}>
        <input type="checkbox" checked={done} disabled={complete.isPending} onChange={(e) => complete.mutate(e.target.checked)} />
        <span>{task.title}{complete.isError && <small role="alert"> (chưa lưu được: {complete.error.message})</small>}</span>
      </label>
      {task.link && (
        <a className="icon-btn" href={task.link} target="_blank" rel="noreferrer" aria-label={`Mở trang của việc: ${task.title}`}>
          <IconExternalLink size={18} aria-hidden />
        </a>
      )}
    </>
  )
}
