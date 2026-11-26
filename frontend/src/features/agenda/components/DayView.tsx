import type { AgendaLesson } from '../types'
import { formatDateLong } from '../utils/date'
import { getAgendaHours, getLessonTime, getLessonsForDate } from '../utils/lessons'
import { LessonCard } from './LessonCard'

interface DayViewProps {
  selectedDate: string
  lessons: AgendaLesson[]
  onSelectLesson?: (lesson: AgendaLesson) => void
  selectedLessonId?: string | null
}

export function DayView({ selectedDate, lessons, onSelectLesson, selectedLessonId }: DayViewProps) {
  const dayLessons = getLessonsForDate(lessons, selectedDate)
  const hours = getAgendaHours(dayLessons.length > 0 ? dayLessons : lessons)
  const hasAnyLesson = dayLessons.length > 0

  return (
    <section aria-labelledby="agenda-dia-titulo" className="card p-5 sm:p-6">
      <div className="mb-4 space-y-1">
        <h3 id="agenda-dia-titulo" className="text-lg font-semibold">
          Dia
        </h3>
        <p className="text-sm text-[var(--muted)]">{formatDateLong(selectedDate)}</p>
      </div>

      {!hasAnyLesson ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
          Nenhuma aula agendada para este dia.
        </p>
      ) : null}

      <div className="space-y-3" aria-label={`Agenda diária de ${formatDateLong(selectedDate)}`}>
        {hours.map((hour) => {
          const lessonsAtHour = dayLessons.filter(
            (lesson) => getLessonTime(lesson.inicioEm).slice(0, 2) === hour.slice(0, 2),
          )
          return (
            <div
              key={hour}
              className="grid gap-3 border-t border-[var(--border)] pt-3 sm:grid-cols-[88px_1fr]"
            >
              <p className="text-sm font-bold text-[var(--muted)]">{hour}</p>
              {lessonsAtHour.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {lessonsAtHour.map((lesson) => (
                    <LessonCard
                      key={lesson.id}
                      lesson={lesson}
                      onSelect={onSelectLesson}
                      isSelected={selectedLessonId === lesson.id}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--muted)]">Sem compromisso neste horário.</p>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
