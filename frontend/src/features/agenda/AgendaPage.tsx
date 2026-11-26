import { useRef, useState } from 'react'
import { Notice } from '../../components/ui'
import { AgendaIndicators } from './components/AgendaIndicators'
import { AgendaToolbar } from './components/AgendaToolbar'
import { DayView } from './components/DayView'
import { LessonCreatePanel } from './components/LessonCreatePanel'
import { LessonDetailsPanel } from './components/LessonDetailsPanel'
import { WeekView } from './components/WeekView'
import { useAgendaLessons } from './hooks/useAgendaLessons'
import { usePublicIndicators } from './hooks/usePublicIndicators'
import type { AgendaIndicator, AgendaLesson, AgendaViewMode } from './types'
import type { AlunoResumoApi } from './types/api'
import { getTodayISODate, getWeekDays, isSameISODate, movePeriod } from './utils/date'
import { getLessonDate } from './utils/lessons'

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

function getLoadErrorMessage(error: unknown): { title: string; message: string } {
  const status = (error as { status?: number } | null)?.status
  if (status === 401 || status === 403) {
    return {
      title: 'Sessão inválida ou sem permissão',
      message: 'Não foi possível carregar a agenda. Verifique sua sessão e tente novamente.',
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return {
      title: 'Erro ao carregar agenda',
      message: error.message,
    }
  }

  return {
    title: 'Erro ao carregar agenda',
    message: 'Não foi possível carregar as aulas. Tente novamente em instantes.',
  }
}

export function AgendaPage({
  lessons: staticLessons,
  indicators: indicatorsOverride,
  initialDate,
  initialView,
  today,
}: AgendaPageProps) {
  const resolvedToday = today ?? getTodayISODate()
  const [selectedDate, setSelectedDate] = useState(initialDate ?? resolvedToday)
  const [view, setView] = useState<AgendaViewMode>(() => initialView ?? getResponsiveDefaultView())
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [createPrefill, setCreatePrefill] = useState<{
    aluno: AlunoResumoApi
    modalidadeId: string
  } | null>(null)
  const createTriggerRef = useRef<HTMLElement | null>(null)
  const detailsTriggerRef = useRef<HTMLElement | null>(null)

  const { lessons, isLoading, isRefreshing, error, refetch } = useAgendaLessons({
    date: selectedDate,
    view,
    staticLessons,
  })
  const {
    data: indicatorsData,
    isLoading: isIndicatorsLoading,
    error: indicatorsError,
    refetch: refetchIndicators,
  } = usePublicIndicators({ enabled: indicatorsOverride === undefined })

  const isStaticMode = staticLessons !== undefined

  const handleViewChange = (nextView: AgendaViewMode) => {
    setView(nextView)
  }

  const handleDateChange = (value: string) => {
    if (!value) return
    setSelectedDate(value)
    setSelectedLessonId(null)
  }

  const handlePrevious = () => {
    setSelectedDate((current) => movePeriod(current, view, -1))
    setSelectedLessonId(null)
  }
  const handleNext = () => {
    setSelectedDate((current) => movePeriod(current, view, 1))
    setSelectedLessonId(null)
  }
  const handleToday = () => {
    setSelectedDate(resolvedToday)
    setSelectedLessonId(null)
  }

  const visibleDates = view === 'week' ? getWeekDays(selectedDate) : [selectedDate]
  const visibleLessons = lessons.filter((lesson) =>
    visibleDates.some((date) => isSameISODate(date, getLessonDate(lesson))),
  )

  const loadError = error ? getLoadErrorMessage(error) : null

  return (
    <div className="space-y-6" data-testid="agenda-page">
      <AgendaIndicators
        indicators={indicatorsOverride}
        data={indicatorsData}
        isLoading={isIndicatorsLoading}
        error={indicatorsError}
        onRetry={refetchIndicators}
      />

      <AgendaToolbar
        view={view}
        selectedDate={selectedDate}
        onViewChange={handleViewChange}
        onPrevious={handlePrevious}
        onNext={handleNext}
        onToday={handleToday}
        onDateChange={handleDateChange}
        onCreateLesson={
          !isStaticMode
            ? () => {
                createTriggerRef.current = document.activeElement as HTMLElement | null
                setCreatePrefill(null)
                setIsCreateOpen(true)
                setSelectedLessonId(null)
              }
            : undefined
        }
      />

      <div aria-live="polite" className="sr-only">
        {view === 'day'
          ? `Visualização diária selecionada para ${selectedDate}.`
          : `Visualização semanal selecionada para a semana de ${selectedDate}.`}
      </div>

      {isCreateOpen && !isStaticMode ? (
        <LessonCreatePanel
          initialDate={selectedDate}
          initialAluno={createPrefill?.aluno ?? null}
          initialModalidadeId={createPrefill?.modalidadeId ?? null}
          title={createPrefill ? 'Criar reposição' : 'Criar aula ou série semanal'}
          description={
            createPrefill
              ? 'Crie uma nova aula de reposição. Esta aula não terá vínculo com a aula original.'
              : 'Preencha os dados, gere a prévia e confirme a criação.'
          }
          onClose={() => {
            setIsCreateOpen(false)
            setCreatePrefill(null)
            createTriggerRef.current?.focus()
          }}
          onCreated={() => {
            setCreatePrefill(null)
            refetch()
          }}
        />
      ) : null}

      {isLoading ? (
        <section className="card p-5 sm:p-6" aria-busy="true" aria-live="polite">
          <p className="text-sm text-[var(--muted)]">Carregando aulas da agenda...</p>
        </section>
      ) : null}

      {!isLoading && loadError ? (
        <div className="space-y-3">
          <Notice variant="error" title={loadError.title} live="polite">
            <p>{loadError.message}</p>
          </Notice>
          {!isStaticMode ? (
            <button type="button" className="btn btn-secondary" onClick={refetch}>
              Tentar novamente
            </button>
          ) : null}
        </div>
      ) : null}

      {!isLoading && !loadError ? (
        <>
          {isRefreshing ? (
            <p aria-live="polite" className="text-sm text-[var(--muted)]">
              Atualizando agenda...
            </p>
          ) : null}

          {view === 'week' ? (
            <WeekView
              selectedDate={selectedDate}
              lessons={visibleLessons}
              onSelectLesson={(lesson) => {
                detailsTriggerRef.current = document.activeElement as HTMLElement | null
                setSelectedLessonId(lesson.id)
                setIsCreateOpen(false)
              }}
              selectedLessonId={selectedLessonId}
            />
          ) : (
            <DayView
              selectedDate={selectedDate}
              lessons={visibleLessons}
              onSelectLesson={(lesson) => {
                detailsTriggerRef.current = document.activeElement as HTMLElement | null
                setSelectedLessonId(lesson.id)
                setIsCreateOpen(false)
              }}
              selectedLessonId={selectedLessonId}
            />
          )}
        </>
      ) : null}

      {selectedLessonId ? (
        <LessonDetailsPanel
          lessonId={selectedLessonId}
          onClose={() => {
            setSelectedLessonId(null)
            detailsTriggerRef.current?.focus()
          }}
          staticLesson={
            isStaticMode ? lessons.find((lesson) => lesson.id === selectedLessonId) : undefined
          }
          onLessonMutated={!isStaticMode ? refetch : undefined}
          onRequestReposicao={
            !isStaticMode
              ? (lesson) => {
                  if (!lesson.alunoId || !lesson.modalidadeId) return
                  createTriggerRef.current = detailsTriggerRef.current
                  setCreatePrefill({
                    aluno: { id: lesson.alunoId, nome: lesson.alunoNome },
                    modalidadeId: lesson.modalidadeId,
                  })
                  setSelectedLessonId(null)
                  setIsCreateOpen(true)
                }
              : undefined
          }
        />
      ) : null}

      {isStaticMode ? (
        <p className="text-xs text-[var(--muted)]">
          Dados exibidos apenas para demonstração da estrutura da Agenda (C1). Sem integração com
          backend.
        </p>
      ) : null}
    </div>
  )
}
