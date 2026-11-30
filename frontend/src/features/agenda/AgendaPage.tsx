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
import { listAlunos } from './services/agendaApi'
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
  const [alunoFilterLabel, setAlunoFilterLabel] = useState('')
  const [statusFilter, setStatusFilter] = useState<AgendaLessonStatus | ''>('')
  const [sort, setSort] = useState(DEFAULT_SORT)
  const [page, setPage] = useState(0)

  // Student filter search (incremental, active+inactive, no bulk load on init)
  const [alunoSearchInput, setAlunoSearchInput] = useState('')
  const [alunoSearchResults, setAlunoSearchResults] = useState<AlunoResumoApi[]>([])
  const [alunoSearchLoading, setAlunoSearchLoading] = useState(false)
  const [alunoSearchPending, setAlunoSearchPending] = useState(false)
  const [alunoSearchError, setAlunoSearchError] = useState<string | null>(null)
  const [alunoSearchApplied, setAlunoSearchApplied] = useState('')
  const [alunoSearchLastActive, setAlunoSearchLastActive] = useState(true)
  const [alunoSearchLastInactive, setAlunoSearchLastInactive] = useState(true)
  const alunoSearchRequestId = useRef(0)
  const alunoSearchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)
  const alunoSearchStateRef = useRef({
    results: [] as AlunoResumoApi[],
    pageActive: 0,
    pageInactive: 0,
    lastActive: true,
    lastInactive: true,
    applied: '',
  })

  function mergeAlunoResults(current: AlunoResumoApi[], incoming: AlunoResumoApi[]) {
    const byId = new Map(current.map((a) => [a.id, a]))
    for (const aluno of incoming) byId.set(aluno.id, aluno)
    return Array.from(byId.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }

  const loadAlunoSearch = useCallback(
    async (nome: string, pageActive: number, pageInactive: number, append: boolean) => {
      const requestId = ++alunoSearchRequestId.current
      setAlunoSearchPending(false)
      setAlunoSearchLoading(true)
      setAlunoSearchError(null)
      try {
        const queries: Array<Promise<{ kind: 'active' | 'inactive'; response: Awaited<ReturnType<typeof listAlunos>> }>> = []
        if (pageActive >= 0) {
          queries.push(
            listAlunos({ nome: nome || undefined, ativo: true, page: pageActive, size: 20 }).then((response) => ({
              kind: 'active' as const,
              response,
            })),
          )
        }
        if (pageInactive >= 0) {
          queries.push(
            listAlunos({ nome: nome || undefined, ativo: false, page: pageInactive, size: 20 }).then((response) => ({
              kind: 'inactive' as const,
              response,
            })),
          )
        }
        const results = await Promise.all(queries)
        if (requestId !== alunoSearchRequestId.current) return

        const prev = alunoSearchStateRef.current
        let next = append ? prev.results : []
        let nextLastActive = append ? prev.lastActive : true
        let nextLastInactive = append ? prev.lastInactive : true
        let nextPageActive = append ? prev.pageActive : 0
        let nextPageInactive = append ? prev.pageInactive : 0

        for (const { kind, response } of results) {
          next = mergeAlunoResults(next, response.content ?? [])
          if (kind === 'active') {
            nextLastActive = response.last
            nextPageActive = response.page
          } else {
            nextLastInactive = response.last
            nextPageInactive = response.page
          }
        }

        alunoSearchStateRef.current = {
          results: next,
          pageActive: nextPageActive,
          pageInactive: nextPageInactive,
          lastActive: nextLastActive,
          lastInactive: nextLastInactive,
          applied: nome,
        }
        setAlunoSearchResults(next)
        setAlunoSearchLastActive(nextLastActive)
        setAlunoSearchLastInactive(nextLastInactive)
        setAlunoSearchApplied(nome)
      } catch (err) {
        if (requestId !== alunoSearchRequestId.current) return
        if (!append) {
          alunoSearchStateRef.current = {
            ...alunoSearchStateRef.current,
            results: [],
            pageActive: 0,
            pageInactive: 0,
            lastActive: true,
            lastInactive: true,
            applied: nome,
          }
          setAlunoSearchResults([])
          setAlunoSearchApplied(nome)
          setAlunoSearchLastActive(true)
          setAlunoSearchLastInactive(true)
        }
        setAlunoSearchError(err instanceof Error ? err.message : 'Não foi possível buscar alunos.')
      } finally {
        if (requestId === alunoSearchRequestId.current) setAlunoSearchLoading(false)
      }
    },
    [],
  )

  function handleAlunoSearchChange(value: string) {
    setAlunoSearchInput(value)
    if (alunoSearchDebounce.current) {
      clearTimeout(alunoSearchDebounce.current)
      alunoSearchDebounce.current = null
    }
    // Invalida imediatamente pesquisa anterior: resultados antigos não podem ser selecionados.
    alunoSearchRequestId.current += 1
    setAlunoSearchPending(value.trim() !== '')
    setAlunoSearchLoading(false)
    setAlunoSearchError(null)
    setAlunoSearchResults([])
    setAlunoSearchApplied('')
    setAlunoSearchLastActive(true)
    setAlunoSearchLastInactive(true)
    alunoSearchStateRef.current = {
      results: [],
      pageActive: 0,
      pageInactive: 0,
      lastActive: true,
      lastInactive: true,
      applied: '',
    }

    const term = value.trim()
    if (!term) return
    alunoSearchDebounce.current = setTimeout(() => {
      alunoSearchDebounce.current = null
      void loadAlunoSearch(term, 0, 0, false)
    }, 350)
  }

  function handleAlunoSearchSubmit() {
    const term = alunoSearchInput.trim()
    if (alunoSearchDebounce.current) {
      clearTimeout(alunoSearchDebounce.current)
      alunoSearchDebounce.current = null
    }
    // Invalida requisição anterior e executa imediatamente para o texto atual.
    alunoSearchRequestId.current += 1
    setAlunoSearchPending(false)
    setAlunoSearchLoading(false)
    setAlunoSearchError(null)
    if (!term) {
      setAlunoSearchResults([])
      setAlunoSearchApplied('')
      setAlunoSearchLastActive(true)
      setAlunoSearchLastInactive(true)
      alunoSearchStateRef.current = {
        results: [],
        pageActive: 0,
        pageInactive: 0,
        lastActive: true,
        lastInactive: true,
        applied: '',
      }
      return
    }
    void loadAlunoSearch(term, 0, 0, false)
  }

  function handleAlunoSearchLoadMore() {
    if (alunoSearchPending || alunoSearchLoading) return
    const prev = alunoSearchStateRef.current
    const term = alunoSearchInput.trim()
    if (!prev.applied || prev.applied !== term) return
    const nextActive = prev.lastActive ? -1 : prev.pageActive + 1
    const nextInactive = prev.lastInactive ? -1 : prev.pageInactive + 1
    if (nextActive < 0 && nextInactive < 0) return
    void loadAlunoSearch(prev.applied, nextActive, nextInactive, true)
  }

  function handleSelectAlunoFilter(aluno: AlunoResumoApi) {
    setAlunoFilter(aluno.id)
    setAlunoFilterLabel(aluno.nome)
  }

  function handleClearAlunoFilter() {
    setAlunoFilter('')
    setAlunoFilterLabel('')
  }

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

  const hasActiveFilters = !!alunoFilter || !!statusFilter || sort !== DEFAULT_SORT
  const alunoSearchHasMore = !alunoSearchLastActive || !alunoSearchLastInactive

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
        <div className="flex flex-col gap-4">
          <h3 id="agenda-filtros-titulo" className="text-base font-semibold">Filtros e ordenação</h3>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_180px_220px]">
            <div className="space-y-2">
              <label className="field-label" htmlFor="agenda-filtro-aluno-busca">
                Filtrar por aluno
              </label>
              {alunoFilter ? (
                <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm">
                  <span>Aluno selecionado: <strong>{alunoFilterLabel || alunoFilter}</strong></span>
                  <Button variant="secondary" onClick={handleClearAlunoFilter} disabled={!!lessons}>
                    Remover filtro
                  </Button>
                </div>
              ) : null}
              <div className="flex gap-2">
                <input
                  id="agenda-filtro-aluno-busca"
                  className="field-input"
                  type="search"
                  value={alunoSearchInput}
                  onChange={(e) => handleAlunoSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAlunoSearchSubmit()
                    }
                  }}
                  placeholder="Buscar aluno por nome (ativos e inativos)"
                  disabled={!!lessons}
                  aria-describedby="agenda-filtro-aluno-ajuda"
                />
                <Button variant="secondary" onClick={handleAlunoSearchSubmit} disabled={!!lessons || alunoSearchLoading}>
                  Buscar
                </Button>
              </div>
              <p id="agenda-filtro-aluno-ajuda" className="text-xs text-[var(--muted)]">
                Busque por nome para localizar alunos ativos ou inativos com aulas no histórico.
              </p>

              {alunoSearchLoading ? (
                <p className="text-sm text-[var(--muted)]" role="status" aria-live="polite">Buscando alunos...</p>
              ) : null}

              {alunoSearchError ? (
                <div className="space-y-2" role="status">
                  <Notice variant="error" title="Erro ao carregar filtro de alunos">
                    {alunoSearchError}{' '}
                    <button
                      type="button"
                      className="link-inline font-semibold"
                      onClick={() => void loadAlunoSearch(alunoSearchApplied || alunoSearchInput.trim(), 0, 0, false)}
                    >
                      Tentar novamente
                    </button>
                  </Notice>
                </div>
              ) : null}

              {!alunoSearchLoading &&
              !alunoSearchPending &&
              !alunoSearchError &&
              alunoSearchApplied !== '' &&
              alunoSearchApplied === alunoSearchInput.trim() ? (
                alunoSearchResults.length > 0 ? (
                  <div className="space-y-2">
                    <ul className="max-h-48 overflow-auto rounded-[var(--radius-md)] border border-[var(--border)]">
                      {alunoSearchResults.map((aluno) => (
                        <li key={aluno.id} className="border-b border-[var(--border)] last:border-b-0">
                          <button
                            type="button"
                            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--surface-muted)]"
                            onClick={() => handleSelectAlunoFilter(aluno)}
                            disabled={!!lessons}
                          >
                            <span>{aluno.nome}</span>
                            <span className="text-xs text-[var(--muted)]">{aluno.ativo === false ? 'Inativo' : 'Ativo'}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    {alunoSearchHasMore ? (
                      <Button
                        variant="secondary"
                        onClick={handleAlunoSearchLoadMore}
                        disabled={alunoSearchLoading || alunoSearchPending}
                      >
                        Carregar mais alunos
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--muted)]" role="status">Nenhum aluno encontrado para a busca informada.</p>
                )
              ) : null}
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
          </div>

          {hasActiveFilters ? (
            <div>
              <Button
                variant="secondary"
                onClick={() => {
                  setAlunoFilter('')
                  setAlunoFilterLabel('')
                  setStatusFilter('')
                  setSort(DEFAULT_SORT)
                }}
              >
                Limpar filtros
              </Button>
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
