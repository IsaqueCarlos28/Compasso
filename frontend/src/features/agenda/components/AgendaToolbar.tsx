import { Button, Input } from '../../../components/ui'
import type { AgendaViewMode } from '../types'
import { formatPeriodLabel, getPeriodTitle } from '../utils/date'

interface AgendaToolbarProps {
  view: AgendaViewMode
  selectedDate: string
  onViewChange: (view: AgendaViewMode) => void
  onPrevious: () => void
  onNext: () => void
  onToday: () => void
  onDateChange: (date: string) => void
  onCreateLesson?: () => void
}

export function AgendaToolbar({
  view,
  selectedDate,
  onViewChange,
  onPrevious,
  onNext,
  onToday,
  onDateChange,
  onCreateLesson,
}: AgendaToolbarProps) {
  return (
    <section aria-labelledby="agenda-controles-titulo" className="card p-5 sm:p-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-bold tracking-[0.16em] text-[var(--muted)] uppercase">
            Agenda
          </p>
          <h2 id="agenda-controles-titulo" className="text-xl font-semibold">
            {getPeriodTitle(view)}
          </h2>
          <p aria-live="polite" className="text-sm text-[var(--muted)]">
            {formatPeriodLabel(selectedDate, view)}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          {onCreateLesson ? <Button onClick={onCreateLesson}>Nova aula</Button> : null}

          <div role="group" aria-label="Alternar visualização" className="flex flex-wrap gap-2">
            <Button
              variant={view === 'day' ? 'primary' : 'secondary'}
              aria-pressed={view === 'day'}
              onClick={() => onViewChange('day')}
            >
              Dia
            </Button>
            <Button
              variant={view === 'week' ? 'primary' : 'secondary'}
              aria-pressed={view === 'week'}
              onClick={() => onViewChange('week')}
            >
              Semana
            </Button>
          </div>

          <div role="group" aria-label="Navegação do período" className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={onPrevious}>
              Período anterior
            </Button>
            <Button variant="secondary" onClick={onToday}>
              Hoje
            </Button>
            <Button variant="secondary" onClick={onNext}>
              Próximo período
            </Button>
          </div>

          <div className="min-w-[220px]">
            <Input
              label="Selecionar data"
              type="date"
              value={selectedDate}
              onChange={(event) => onDateChange(event.target.value)}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
