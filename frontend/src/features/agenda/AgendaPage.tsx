import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Notice } from '../../components/ui'
import { getRateLimitMessage } from '../../services/api/errors'
import type { ApiError } from '../../types/api'
import { AgendaIndicators } from './components/AgendaIndicators'
import { AgendaToolbar } from './components/AgendaToolbar'
import { DayView } from './components/DayView'
import { LessonCreatePanel } from './components/LessonCreatePanel'
import { LessonDetailsPanel } from './components/LessonDetailsPanel'
import { WeekView } from './components/WeekView'
import { useAgendaLessons } from './hooks/useAgendaLessons'
import { usePublicIndicators } from './hooks/usePublicIndicators'
import { listAlunosResumo } from './services/agendaApi'
import type { AgendaIndicator, AgendaLesson, AgendaLessonStatus, AgendaViewMode } from './types'
import type { AlunoResumoApi } from './types/api'
import { formatDayLabel, getTodayISODate, getWeekDays, isSameISODate, movePeriod } from './utils/date'
import { getLessonDate } from './utils/lessons'

export interface AgendaPageProps {
  lessons?: AgendaLesson[]
  indicators?: AgendaIndicator[]
  initialDate?: string
  initialView?: AgendaViewMode
  today?: string
}

const AGENDA_STATUS_FILTERS: Array<{ value: AgendaLessonStatus | ''; label: string }> = [
  { value: '', label: 'Todos os status' },
  { value: 'AGENDADA', label: 'Agendada' },
  { value: 'DADA', label: 'Dada' },
  { value: 'FALTA', label: 'Falta' },
]

const AGENDA_SORT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'inicioEm,asc', label: 'Início (mais cedo)' },
  { value: 'inicioEm,desc', label: 'Início (mais tarde)' },
  { value: 'fimEm,asc', label: 'Fim (mais cedo)' },
  { value: 'fimEm,desc', label: 'Fim (mais tarde)' },
  { value: 'status,asc', label: 'Status (A-Z)' },
  { value: 'status,desc', label: 'Status (Z-A)' },
  { value: 'id,asc', label: 'ID (crescente)' },
  { value: 'id,desc', label: 'ID (decrescente)' },
]

const DEFAULT_SORT = 'inicioEm,asc'
const DEFAULT_PAGE_SIZE = 20

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true
  const message = (error as { message?: unknown } | null)?.message
  return typeof message === 'string' && /failed to fetch|networkerror|load failed/i.test(message)
}

function getAgendaLoadError(error: unknown): { title: string; message: string } {
  const apiError = error as Partial<ApiError> | null
  const status = apiError?.status
  if (status === 401 || status === 403)
    return {
      title: 'Sessão inválida ou sem permissão',
      message: 'Sua sessão expirou ou você não tem permissão para acessar a agenda.',
    }
  if (status === 409)
    return {
      title: 'Conflito ao carregar agenda',
      message:
        apiError?.problem?.detail ??
        apiError?.problem?.title ??
        'Os dados da agenda foram alterados. Atualize e tente novamente.',
    }
  if (status === 422)
    return {
      title: 'Não foi possível carregar a agenda',
      message:
        apiError?.problem?.detail ??
        apiError?.problem?.title ??
        'A solicitação não pôde ser processada. Revise os filtros e tente novamente.',
    }
  if (status === 429)
    return {
      title: 'Muitas tentativas',
      message: getRateLimitMessage(
        apiError,
        'Muitas solicitações em pouco tempo. Aguarde antes de tentar novamente.',
      ),
    }
  if (typeof status === 'number' && status >= 500)
    return {
      title: 'Serviço indisponível',
      message: 'O serviço está temporariamente indisponível. Tente novamente em instantes.',
    }
  if (isNetworkError(error))
    return {
      title: 'Falha de conexão',
      message: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    }
  return {
    title: 'Erro ao carregar agenda',
    message: 'Não foi possível carregar as aulas. Verifique sua conexão e tente novamente.',
  }
}

function getResponsiveView(): AgendaViewMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'day'
  return window.matchMedia('(min-width: 768px)').matches ? 'week' : 'day'
}

export function AgendaPage({
  lessons,
  indicators,
  initialDate,
  initialView,
  today = getTodayISODate(),
}: AgendaPageProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate ?? today)
  const [view, setView] = useState<AgendaViewMode>(initialView ?? getResponsiveView())
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)
  const [viewNotice, setViewNotice] = useState<string | null>(null)
  const [hasUserChangedView, setHasUserChangedView] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [reposicaoContext, setReposicaoContext] = useState<{
    alunoId: string
    alunoNome: string
    modalidadeId?: string | null
  } | null>(null)
  const layoutRef = useRef<HTMLDivElement | null>(null)
  const detailsTriggerRef = useRef<HTMLElement | null>(null)
  const createTriggerRef = useRef<HTMLElement | null>(null)

  // Filters / pagination / sorting
  const [alunoFilter, setAlunoFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<AgendaLessonStatus | ''>('')
  const [sort, setSort] = useState(DEFAULT_SORT)
  const [page, setPage] = useState(0)

  // Student options for filter
  const [alunoOptions, setAlunoOptions] = useState<AlunoResumoApi[]>([])
  const [alunosLoading, setAlunosLoading] = useState(false)
  const [alunosError, setAlunosError] = useState<string | null>(null)

  const loadAlunoOptions = useCallback(async () => {
    setAlunosLoading(true)
    setAlunosError(null)
    try {
      const alunos = await listAlunosResumo()
      setAlunoOptions(alunos ?? [])
    } catch {
      setAlunoOptions([])
      setAlunosError('Não foi possível carregar os alunos para o filtro.')
    } finally {
      setAlunosLoading(false)
    }
  }, [])

  useEffect(() => {
    if (lessons) return
    void loadAlunoOptions()
  }, [lessons, loadAlunoOptions])

  // Reset page on period/filter/sort changes
  useEffect(() => {
    setPage(0)
  }, [selectedDate, view, alunoFilter, statusFilter, sort])

  const {
    lessons: sourceLessons,
    page: pageMeta,
    isLoading,
    isRefreshing,
    error,
    lookupError,
    refetch,
  } = useAgendaLessons({
    date: selectedDate,
    view,
    filters: {
      alunoId: alunoFilter || undefined,
      status: statusFilter || undefined,
      page,
      size: DEFAULT_PAGE_SIZE,
      sort,
    },
    staticLessons: lessons,
  })

  // Clamp page if current page is out of range after data changes
  useEffect(() => {
    if (!pageMeta) return
    if (pageMeta.totalPages > 0 && page >= pageMeta.totalPages) {
      setPage(Math.max(0, pageMeta.totalPages - 1))
    }
  }, [page, pageMeta])

  const selectedLesson = sourceLessons.find((lesson) => lesson.id === selectedLessonId) ?? null
  const weekDays = getWeekDays(selectedDate)
  const selectedLessonDay = selectedLesson ? getLessonDate(selectedLesson) : null
  const selectedLessonWeekIndex = selectedLessonDay
    ? weekDays.findIndex((weekDay) => isSameISODate(weekDay, selectedLessonDay))
    : -1

  const indicatorsQuery = usePublicIndicators({ enabled: !indicators })

  function handleViewChange(nextView: AgendaViewMode) {
    if (nextView === view) return
    setHasUserChangedView(true)
    setView(nextView)
    setViewNotice(nextView === 'day' ? 'Visualização alterada para Dia.' : 'Visualização alterada para Semana.')
  }

  function handleSelectDate(nextDate: string) {
    if (!nextDate) return
    setSelectedDate(nextDate)
    setSelectedLessonId(null)
  }

  function handleOpenDetails(lessonId: string) {
    detailsTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSelectedLessonId(lessonId)
  }

  function handleCloseDetails() {
    setSelectedLessonId(null)
    requestAnimationFrame(() => detailsTriggerRef.current?.focus())
  }

  function handleCreateLesson() {
    createTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setReposicaoContext(null)
    setSelectedLessonId(null)
    setCreateOpen(true)
  }

  function handleCloseCreate() {
    setCreateOpen(false)
    setReposicaoContext(null)
    requestAnimationFrame(() => createTriggerRef.current?.focus())
  }

  function handleLessonMutated() {
    refetch()
  }

  function handleRequestReposicao(lesson: AgendaLesson) {
    if (!lesson.alunoId) return
    setReposicaoContext({
      alunoId: lesson.alunoId,
      alunoNome: lesson.alunoNome,
      modalidadeId: lesson.modalidadeId ?? null,
    })
    setSelectedLessonId(null)
    setCreateOpen(true)
  }

  function handleRetryAlunos() {
    void loadAlunoOptions()
  }

  const hasActiveFilters = !!alunoFilter || !!statusFilter || sort !== DEFAULT_SORT

  return (
    <div className="space-y-6" ref={layoutRef} data-testid="agenda-page">
      <a href="#agenda-calendario" className="skip-link">
        Ir para calendário
      </a>

      <AgendaToolbar
        view={view}
        selectedDate={selectedDate}
        onViewChange={handleViewChange}
        onPrevious={() => handleSelectDate(movePeriod(selectedDate, view, -1))}
        onNext={() => handleSelectDate(movePeriod(selectedDate, view, 1))}
        onToday={() => handleSelectDate(today)}
        onDateChange={handleSelectDate}
        onCreateLesson={!lessons ? handleCreateLesson : undefined}
      />

      <section aria-labelledby="agenda-filtros-titulo" className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <label className="field-label" htmlFor="agenda-filtro-aluno">
                Filtrar por aluno
              </label>
              <select
                id="agenda-filtro-aluno"
                className="field-input"
                value={alunoFilter}
                onChange={(e) => setAlunoFilter(e.target.value)}
                disabled={!!lessons || alunosLoading}
                aria-describedby={alunosError ? 'agenda-filtro-aluno-erro' : undefined}
              >
                <option value="">Todos os alunos</option>
                {alunoOptions.map((aluno) => (
                  <option key={aluno.id} value={aluno.id}>
                    {aluno.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[180px]">
              <label className="field-label" htmlFor="agenda-filtro-status">
                Status
              </label>
              <select
                id="agenda-filtro-status"
                className="field-input"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AgendaLessonStatus | '')}
                disabled={!!lessons}
              >
                {AGENDA_STATUS_FILTERS.map((option) => (
                  <option key={option.value || 'todos'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[220px]">
              <label className="field-label" htmlFor="agenda-ordenacao">
                Ordenar por
              </label>
              <select
                id="agenda-ordenacao"
                className="field-input"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                disabled={!!lessons}
              >
                {AGENDA_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setAlunoFilter('')
                  setStatusFilter('')
                  setSort(DEFAULT_SORT)
                }}
              >
                Limpar filtros
              </Button>
            ) : null}
          </div>

          {alunosError ? (
            <div id="agenda-filtro-aluno-erro" className="space-y-2" role="status">
              <Notice variant="error" title="Erro ao carregar filtro de alunos">
                {alunosError}{' '}
                <button type="button" className="link-inline font-semibold" onClick={handleRetryAlunos}>
                  Tentar novamente
                </button>
              </Notice>
            </div>
          ) : null}
        </div>
      </section>

      <AgendaIndicators
        indicators={indicators}
        data={indicatorsQuery.data}
        isLoading={indicatorsQuery.isLoading}
        error={indicatorsQuery.error}
        onRetry={indicatorsQuery.refetch}
      />

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {viewNotice ?? ''}
        {hasUserChangedView && !viewNotice
          ? view === 'day'
            ? 'Visualização Dia ativa.'
            : 'Visualização Semana ativa.'
          : ''}
      </p>

      {lookupError ? (
        <Notice variant="warning" title="Alguns dados auxiliares não puderam ser atualizados">
          Não foi possível atualizar nomes de alunos ou modalidades. Os dados exibidos podem estar
          incompletos.{' '}
          <button type="button" className="link-inline font-semibold" onClick={() => refetch()}>
            Tentar novamente
          </button>
        </Notice>
      ) : null}

      <div
        className={
          selectedLesson || createOpen
            ? 'grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] xl:items-start'
            : 'space-y-6'
        }
      >
        <div className="space-y-3">
          {isLoading ? (
            <output
              aria-live="polite"
              className="block rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--muted)]"
            >
              Carregando aulas da agenda...
            </output>
          ) : null}

          {isRefreshing && !isLoading ? (
            <output
              aria-live="polite"
              className="block rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--muted)]"
            >
              Atualizando agenda...
            </output>
          ) : null}

          {error ? (
            (() => {
              const loadError = getAgendaLoadError(error)
              return (
                <Notice variant="error" title={loadError.title}>
                  <p>{loadError.message}</p>
                  <div className="mt-3">
                    <Button variant="secondary" onClick={() => refetch()}>
                      Tentar novamente
                    </Button>
                  </div>
                </Notice>
              )
            })()
          ) : !isLoading ? (
            <div id="agenda-calendario" tabIndex={-1} className="focus:outline-none">
              {view === 'day' ? (
                <DayView
                  selectedDate={selectedDate}
                  lessons={sourceLessons}
                  onSelectLesson={(lesson) => handleOpenDetails(lesson.id)}
                  selectedLessonId={selectedLessonId}
                />
              ) : (
                <WeekView
                  selectedDate={selectedDate}
                  lessons={sourceLessons}
                  onSelectLesson={(lesson) => handleOpenDetails(lesson.id)}
                  selectedLessonId={selectedLessonId}
                />
              )}
            </div>
          ) : null}

          {!isLoading && !error && pageMeta ? (
            <nav
              aria-label="Paginação da agenda"
              className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-sm text-[var(--muted)]" aria-live="polite">
                Página {pageMeta.totalPages === 0 ? 0 : pageMeta.page + 1} de {pageMeta.totalPages}
                {' · '}
                {pageMeta.totalElements}{' '}
                {pageMeta.totalElements === 1 ? 'aula encontrada' : 'aulas encontradas'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setPage(0)}
                  disabled={pageMeta.first || pageMeta.totalPages === 0}
                >
                  Primeira
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={pageMeta.first || pageMeta.totalPages === 0}
                >
                  Anterior
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={pageMeta.last || pageMeta.totalPages === 0}
                >
                  Próxima
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setPage(Math.max(0, pageMeta.totalPages - 1))}
                  disabled={pageMeta.last || pageMeta.totalPages === 0}
                >
                  Última
                </Button>
              </div>
            </nav>
          ) : null}
        </div>

        {createOpen ? (
          <LessonCreatePanel
            initialDate={selectedDate}
            onClose={handleCloseCreate}
            onCreated={() => {
              refetch()
            }}
            initialAluno={
              reposicaoContext
                ? { id: reposicaoContext.alunoId, nome: reposicaoContext.alunoNome }
                : null
            }
            initialModalidadeId={reposicaoContext?.modalidadeId ?? null}
            title={reposicaoContext ? 'Criar reposição' : undefined}
            description={
              reposicaoContext
                ? `Reposição para ${reposicaoContext.alunoNome}. Esta será uma nova aula e não terá vínculo com a aula original.`
                : undefined
            }
          />
        ) : selectedLesson ? (
          <LessonDetailsPanel
            lessonId={selectedLesson.id}
            staticLesson={lessons ? selectedLesson : undefined}
            onClose={handleCloseDetails}
            onLessonMutated={handleLessonMutated}
            onRequestReposicao={handleRequestReposicao}
          />
        ) : null}
      </div>

      {selectedLesson && view === 'week' ? (
        <p className="sr-only" role="status">
          {selectedLessonWeekIndex >= 0
            ? `Aula selecionada no dia ${formatDayLabel(weekDays[selectedLessonWeekIndex] ?? selectedDate)} da semana exibida.`
            : 'Aula selecionada fora da semana exibida.'}
        </p>
      ) : null}
    </div>
  )
}
