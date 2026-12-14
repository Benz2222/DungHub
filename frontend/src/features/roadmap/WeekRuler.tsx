import type { RoadmapPhase } from '../../api/types'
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
    <div className="ruler">
      <ol aria-label="Các giai đoạn của lộ trình">
        {blocks.map((p) => (
          <li
            key={p.id}
            style={{ flex: `${daysBetween(p.startDate, p.endDate) + 1} 1 0` }}
            aria-current={p.isCurrent ? 'step' : undefined}
            title={`${p.title}: ${p.completedCount}/${p.totalCount} việc`}
          >
            <i style={{ width: `${p.percent}%` }} />
            <span>{p.title.replace(/^Tuần /, 'T').replace(/^(T[\d–]+): (.)/, (_, weeks: string, letter: string) => `${weeks} ${letter}`)}<span className="sr-only">, xong {p.completedCount} trên {p.totalCount} việc</span></span>
          </li>
        ))}
      </ol>
      <div className={position > 75 ? 'ruler-today late' : 'ruler-today'} style={{ left: `${position}%` }}><b>{marker}</b></div>
    </div>
  )
}
