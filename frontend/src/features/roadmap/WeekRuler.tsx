import type { RoadmapPhase } from '../../api/types'
import { Creature } from '../../components/Creatures'
import { daysBetween, shortDate } from '../../lib/format'

/** Where today falls in the whole roadmap. Each block is one phase, as wide as it is long, filled by its progress. */
export function WeekRuler({ phases, today }: { phases: RoadmapPhase[]; today: string }) {
  const blocks = phases.filter((p) => !p.isParallel)
  const first = blocks[0]
  const last = blocks.at(-1)
  if (!first || !last) return null

  const total = daysBetween(first.startDate, last.endDate) + 1
  const elapsed = daysBetween(first.startDate, today)
  const position = Math.min(100, Math.max(0, ((elapsed + 0.5) / total) * 100))
  const week = Math.floor(elapsed / 7) + 1
  const marker = elapsed < 0 ? `Bắt đầu ${shortDate(first.startDate)}` : elapsed >= total ? 'Đã hết lộ trình' : `Hôm nay, tuần ${week}`

  return (
    <section className="card ruler" aria-label="Vị trí trong lộ trình">
      <div className="ruler-track">
        <div className={position > 60 ? 'ruler-today late' : 'ruler-today'} style={{ left: `${position}%` }}><Creature name="turtle" /><b>{marker}</b></div>
      </div>
      <ol aria-label="Các giai đoạn của lộ trình">
        {blocks.map((p) => {
          const [weeks, topic] = p.title.split(/: (.*)/)
          return (
            <li key={p.id} data-tone="purple" style={{ flex: `${daysBetween(p.startDate, p.endDate) + 1} 1 0` }} aria-current={p.isCurrent ? 'step' : undefined}>
              <span className="bar" aria-hidden><i style={{ width: `${p.percent}%` }} /></span>
              <span className="ruler-weeks num">{weeks?.replace(/^Tuần /, 'T')}</span>
              {topic && <span className="ruler-topic">{topic}</span>}
              <span className="sr-only">, xong {p.completedCount} trên {p.totalCount} việc</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
