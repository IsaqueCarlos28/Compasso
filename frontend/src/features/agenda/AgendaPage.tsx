import { useState } from 'react'
import { AgendaIndicators } from './components/AgendaIndicators'
import { AgendaToolbar } from './components/AgendaToolbar'
import { DayView } from './components/DayView'
import { WeekView } from './components/WeekView'
import { agendaIndicatorsFixture, agendaLessonsFixture, AGENDA_REFERENCE_DATE } from './data/fixtures'
import type { AgendaIndicator, AgendaLesson, AgendaViewMode } from './types'
import { getTodayISODate, getWeekDays, isSameISODate, movePeriod } from './utils/date'
export interface AgendaPageProps {
  lessons?: AgendaLesson[]
  indicators?: AgendaIndicator[]
  initialDate?: string
  initialView?: AgendaViewMode
  today?: string
}

function getResponsiveDefaultView(): AgendaViewMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'week'
  }
  return window.matchMedia('(min-width: 768px)').matches ? 'week' : 'day'
}

export function AgendaPage({
  lessons = agendaLessonsFixture,
  indicators = agendaIndicatorsFixture,
  initialDate,
  initialView,
  today,
}: AgendaPageProps) {
  const resolvedToday = today ?? getTodayISODate()
  const [selectedDate, setSelectedDate] = useState(initialDate ?? AGENDA_REFERENCE_DATE)
  const [view, setView] = useState<AgendaViewMode>(() => initialView ?? getResponsiveDefaultView())

  const handleViewChange = (nextView: AgendaViewMode) => {
    setView(nextView)
  }

  const handleDateChange = (value: string) => {
    if (!value) return
    setSelectedDate(value)
  }

  const handlePrevious = () => setSelectedDate((current) => movePeriod(current, view, -1))
  const handleNext = () => setSelectedDate((current) => movePeriod(current, view, 1))
  const handleToday = () => setSelectedDate(resolvedToday)

  const visibleDates = view === 'week' ? getWeekDays(selectedDate) : [selectedDate]
  const visibleLessons = lessons.filter((lesson) =>
    visibleDates.some((date) => isSameISODate(date, lesson.inicioEm.slice(0, 10))),
  )

  return (
    <div className="space-y-6" data-testid="agenda-page">
      <AgendaIndicators indicators={indicators} />

      <AgendaToolbar
        view={view}
        selectedDate={selectedDate}
        onViewChange={handleViewChange}
        onPrevious={handlePrevious}
        onNext={handleNext}
        onToday={handleToday}
        onDateChange={handleDateChange}
      />

      <div aria-live="polite" className="sr-only">
        {view === 'day'
          ? `Visualização diária selecionada para ${selectedDate}.`
          : `Visualização semanal selecionada para a semana de ${selectedDate}.`}
      </div>

      {view === 'week' ? (
        <WeekView selectedDate={selectedDate} lessons={visibleLessons} />
      ) : (
        <DayView selectedDate={selectedDate} lessons={visibleLessons} />
      )}

      <p className="text-xs text-[var(--muted)]">
        Dados exibidos apenas para demonstração da estrutura da Agenda (C1). Sem integração com backend.
      </p>
    </div>
  )
}
