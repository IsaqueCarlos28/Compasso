import { Badge } from '../../../components/ui'
import type { AgendaLesson } from '../types'
import { formatLessonTimeRange, LESSON_STATUS_LABELS, LESSON_STATUS_VARIANTS } from '../utils/lessons'

interface LessonCardProps {
  lesson: AgendaLesson
}

export function LessonCard({ lesson }: LessonCardProps) {
  return (
    <article
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm"
      aria-label={`${formatLessonTimeRange(lesson)}, ${lesson.alunoNome}, ${lesson.modalidade}, status ${LESSON_STATUS_LABELS[lesson.status]}`}
    >
      <p className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
        {formatLessonTimeRange(lesson)}
      </p>
      <p className="mt-1 text-sm font-bold text-[var(--ink)]">{lesson.alunoNome}</p>
      <p className="mt-1 text-sm text-[var(--text)]">{lesson.modalidade}</p>
      <div className="mt-2">
        <Badge variant={LESSON_STATUS_VARIANTS[lesson.status]}>{LESSON_STATUS_LABELS[lesson.status]}</Badge>
      </div>
    </article>
  )
}
