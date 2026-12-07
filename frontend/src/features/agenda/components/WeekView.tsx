import type { AgendaLesson } from '../types'
import { formatDayLabel, getWeekDays } from '../utils/date'
import { getAgendaHours, getLessonTime, getLessonsForDate } from '../utils/lessons'
import { ScrollableRegion } from '../../../components/ui/ScrollableRegion'
import { LessonCard } from './LessonCard'

interface WeekViewProps {
  selectedDate: string
  lessons: AgendaLesson[]
  onSelectLesson?: (lesson: AgendaLesson) => void
  selectedLessonId?: string | null
}

export function WeekView({
  selectedDate,
  lessons,
  onSelectLesson,
  selectedLessonId,
}: WeekViewProps) {
  const days = getWeekDays(selectedDate)
  const hours = getAgendaHours(lessons)

  return (
    <section aria-labelledby="agenda-semana-titulo" className="card p-5 sm:p-6">
      <div className="mb-4 space-y-1">
        <h3 id="agenda-semana-titulo" className="text-lg font-semibold">
          Semana
        </h3>
        <p className="text-sm text-[var(--muted)]">
          Exibição semanal com horários e aulas agendadas.
        </p>
      </div>

      <ScrollableRegion className="table-wrap" label="Agenda semanal">
        <table className="data-table min-w-[920px]" aria-label="Agenda semanal">
          <caption className="sr-only">
            Agenda semanal com aulas organizadas por horário e dia da semana.
          </caption>
          <thead>
            <tr>
              <th scope="col">Horário</th>
              {days.map((day) => (
                <th scope="col" key={day}>
                  {formatDayLabel(day)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hours.map((hour) => (
              <tr key={hour}>
                <th scope="row" className="whitespace-nowrap text-[var(--muted)]">
                  {hour}
                </th>
                {days.map((day) => {
                  const dayLessons = getLessonsForDate(lessons, day).filter(
                    (lesson) => getLessonTime(lesson.inicioEm).slice(0, 2) === hour.slice(0, 2),
                  )
                  return (
                    <td key={`${day}-${hour}`} className="min-w-[180px] align-top">
                      {dayLessons.length > 0 ? (
                        <div className="flex flex-col gap-2">
                          {dayLessons.map((lesson) => (
                            <LessonCard
                              key={lesson.id}
                              lesson={lesson}
                              onSelect={onSelectLesson}
                              isSelected={selectedLessonId === lesson.id}
                            />
                          ))}
                        </div>
                      ) : (
                        <span className="text-sm text-[var(--muted)]">Sem aula</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollableRegion>
    </section>
  )
}
