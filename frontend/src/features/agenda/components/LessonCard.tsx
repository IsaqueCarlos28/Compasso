import { Badge } from '../../../components/ui'
import type { AgendaLesson } from '../types'
import { formatLessonTimeRange, LESSON_STATUS_LABELS, LESSON_STATUS_VARIANTS } from '../utils/lessons'

interface LessonCardProps {
  lesson: AgendaLesson
  onSelect?: (lesson: AgendaLesson) => void
  isSelected?: boolean
}

export function LessonCard({ lesson, onSelect, isSelected = false }: LessonCardProps) {
  const className = `rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm text-left w-full ${
    onSelect ? 'cursor-pointer hover:bg-[var(--surface-muted)]' : ''
  } ${isSelected ? 'ring-2 ring-[var(--focus)]' : ''}`

  const content = (
    <>
      <p className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
        {formatLessonTimeRange(lesson)}
      </p>
      <p className="mt-1 text-sm font-bold text-[var(--ink)]">{lesson.alunoNome}</p>
      <p className="mt-1 text-sm text-[var(--text)]">{lesson.modalidade}</p>
      <div className="mt-2">
        <Badge variant={LESSON_STATUS_VARIANTS[lesson.status]}>{LESSON_STATUS_LABELS[lesson.status]}</Badge>
      </div>
    </>
  )

  if (onSelect) {
    return (
      <button
        type="button"
        className={className}
        onClick={() => onSelect(lesson)}
        aria-label={`${formatLessonTimeRange(lesson)}, ${lesson.alunoNome}, ${lesson.modalidade}, situação: ${LESSON_STATUS_LABELS[lesson.status]}. Abrir detalhes.`}
        aria-pressed={isSelected}
      >
        {content}
      </button>
    )
  }

  return (
    <article
      className={className}
      aria-label={`${formatLessonTimeRange(lesson)}, ${lesson.alunoNome}, ${lesson.modalidade}, situação: ${LESSON_STATUS_LABELS[lesson.status]}`}
    >
      {content}
    </article>
  )
}
