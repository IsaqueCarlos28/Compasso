import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Badge, Button, Notice } from '../../../components/ui'
import { getRateLimitMessage } from '../../../services/api/errors'
import type { ApiError } from '../../../types/api'
import { fetchLessonDetails } from '../hooks/useAgendaLessons'
import {
  cancelAula,
  patchAula,
  previewAulaCancellation,
  rescheduleAula,
  updateAulaStatus,
} from '../services/agendaApi'
import type { AgendaLesson, AgendaLessonStatus } from '../types'
import type { AulaCancelamentoPreviewApi } from '../types/api'
import { toLocalDateTimeRFC3339 } from '../utils/period'
import {
  formatLessonTimeRange,
  getLessonDate,
  getLessonTime,
  LESSON_STATUS_LABELS,
  LESSON_STATUS_VARIANTS,
} from '../utils/lessons'

interface LessonDetailsPanelProps {
  lessonId: string
  onClose: () => void
  staticLesson?: AgendaLesson
  onLessonMutated?: () => void
  onRequestReposicao?: (lesson: AgendaLesson) => void
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true
  const message = (error as { message?: unknown } | null)?.message
  return typeof message === 'string' && /failed to fetch|networkerror|load failed/i.test(message)
}

function getErrorMessage(error: unknown): { title: string; message: string } {
  const apiError = error as Partial<ApiError> | null
  const status = apiError?.status
  if (status === 404) {
    return {
      title: 'Aula não encontrada',
      message: 'A aula selecionada não foi encontrada ou não está mais disponível.',
    }
  }
  if (status === 401 || status === 403) {
    return {
      title: 'Sem permissão',
      message: 'Seu acesso expirou ou você não tem permissão para ver esta aula. Entre novamente.',
    }
  }
  if (status === 409) {
    return {
      title: 'A aula mudou',
      message:
        (apiError?.problem?.detail as string | undefined) ||
        'Não foi possível concluir porque a aula pode ter mudado. Atualize e tente novamente.',
    }
  }
  if (status === 400) {
    return {
      title: 'Não foi possível concluir',
      message:
        (apiError?.problem?.detail as string | undefined) ||
        'Confira as informações e tente novamente.',
    }
  }
  if (status === 422) {
    return {
      title: 'Não foi possível concluir',
      message:
        (apiError?.problem?.detail as string | undefined) ||
        'Não foi possível concluir. Confira as informações e tente novamente.',
    }
  }
  if (status === 429) {
    return {
      title: 'Muitas tentativas',
      message: getRateLimitMessage(
        apiError,
        'Muitas tentativas em pouco tempo. Aguarde antes de tentar novamente.',
      ),
    }
  }
  if (typeof status === 'number' && status >= 500) {
    return {
      title: 'Serviço indisponível',
      message: 'O serviço está temporariamente indisponível. Tente novamente em instantes.',
    }
  }
  if (isNetworkError(error)) {
    return {
      title: 'Falha de conexão',
      message: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    }
  }
  return {
    title: 'Erro ao carregar detalhes',
    message: 'Não foi possível carregar os detalhes da aula. Tente novamente.',
  }
}

function getActionError(error: unknown, fallback: string): string {
  const apiError = error as Partial<ApiError> | null
  const status = apiError?.status
  if (status === 409)
    return (
      (apiError?.problem?.detail as string | undefined) ??
      (apiError?.problem?.title as string | undefined) ??
      'A aula foi alterada enquanto você a editava. Atualize e tente novamente.'
    )
  if (status === 422)
    return (
      (apiError?.problem?.detail as string | undefined) ??
      (apiError?.problem?.title as string | undefined) ??
      'Não foi possível concluir. Confira as informações e tente novamente.'
    )
  if (status === 429)
    return getRateLimitMessage(
      apiError,
      'Muitas tentativas em pouco tempo. Aguarde antes de tentar novamente.',
    )
  if (typeof status === 'number' && status >= 500)
    return 'O serviço está temporariamente indisponível. Tente novamente em instantes.'
  if (isNetworkError(error))
    return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'
  const detail = apiError?.problem?.detail
  if (typeof detail === 'string' && detail.trim()) return detail
  const title = apiError?.problem?.title
  if (typeof title === 'string' && title.trim()) return title
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function toDateInput(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value.slice(0, 10)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function toTimeInput(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) {
    const m = value.match(/T(\d{2}:\d{2})/)
    return m?.[1] ?? ''
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const COBRANCA_LABELS: Record<string, string> = {
  PENDENTE: 'Pendente',
  PAGO: 'Pago',
  CANCELADO: 'Cancelada',
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatCivilDate(value: string): string {
  const [y, m, d] = value.split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

export function LessonDetailsPanel({
  lessonId,
  onClose,
  staticLesson,
  onLessonMutated,
  onRequestReposicao,
}: LessonDetailsPanelProps) {
  const [lesson, setLesson] = useState<AgendaLesson | null>(staticLesson ?? null)
  const [isLoading, setIsLoading] = useState(!staticLesson)
  const [error, setError] = useState<unknown>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [editObservacoes, setEditObservacoes] = useState('')
  const [editLoading, setEditLoading] = useState(false)

  const [rescheduleOpen, setRescheduleOpen] = useState(false)
  const [rescheduleDate, setRescheduleDate] = useState('')
  const [rescheduleInicio, setRescheduleInicio] = useState('')
  const [rescheduleFim, setRescheduleFim] = useState('')
  const [rescheduleLoading, setRescheduleLoading] = useState(false)

  const [cancelPreview, setCancelPreview] = useState<AulaCancelamentoPreviewApi | null>(null)
  const [cancelPreviewLoading, setCancelPreviewLoading] = useState(false)
  const [cancelConfirmLoading, setCancelConfirmLoading] = useState(false)

  const [statusLoading, setStatusLoading] = useState<AgendaLessonStatus | null>(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [lessonId])

  const isDirty =
    !!lesson &&
    ((editOpen && (editObservacoes !== (lesson.observacoes ?? ''))) ||
      (rescheduleOpen &&
        (rescheduleDate !== getLessonDate(lesson) ||
          rescheduleInicio !== getLessonTime(lesson.inicioEm) ||
          rescheduleFim !== getLessonTime(lesson.fimEm))))

  function requestClose() {
    if (isDirty && !window.confirm('Você tem alterações não salvas. Quer descartá-las?')) {
      return
    }
    onClose()
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  })

  useEffect(() => {
    if (lesson?.status !== 'AGENDADA') {
      setEditOpen(false)
      setRescheduleOpen(false)
      setCancelPreview(null)
    }
  }, [lesson?.status])

  async function loadDetails(activeRef?: { current: boolean }, silent = false) {
    if (staticLesson) return
    if (!silent) setIsLoading(true)
    setError(null)
    try {
      const details = await fetchLessonDetails(lessonId)
      if (activeRef && !activeRef.current) return
      setLesson(details)
    } catch (err) {
      if (activeRef && !activeRef.current) return
      setError(err)
    } finally {
      if ((!activeRef || activeRef.current) && !silent) setIsLoading(false)
    }
  }

  useEffect(() => {
    if (staticLesson) {
      setLesson(staticLesson)
      setIsLoading(false)
      setError(null)
      return
    }

    const activeRef = { current: true }
    setLesson(null)
    setActionError(null)
    setActionMessage(null)
    setEditOpen(false)
    setRescheduleOpen(false)
    setCancelPreview(null)
    void loadDetails(activeRef)
    return () => {
      activeRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, staticLesson])

  const errorInfo = error ? getErrorMessage(error) : null
  const isStatic = staticLesson !== undefined
  const canMutate = !isStatic && !!lesson
  const isMutating =
    editLoading ||
    rescheduleLoading ||
    cancelPreviewLoading ||
    cancelConfirmLoading ||
    statusLoading !== null


  function openEdit() {
    if (!lesson || lesson.status !== 'AGENDADA' || isMutating) return
    setEditObservacoes(lesson.observacoes ?? '')
    setEditOpen(true)
    setRescheduleOpen(false)
    setCancelPreview(null)
    setActionError(null)
    setActionMessage(null)
  }

  function openReschedule() {
    if (!lesson || lesson.status !== 'AGENDADA' || isMutating) return
    setRescheduleDate(toDateInput(lesson.inicioEm))
    setRescheduleInicio(toTimeInput(lesson.inicioEm))
    setRescheduleFim(toTimeInput(lesson.fimEm))
    setRescheduleOpen(true)
    setEditOpen(false)
    setCancelPreview(null)
    setActionError(null)
    setActionMessage(null)
  }

  async function handleEditSubmit(e: FormEvent) {
    e.preventDefault()
    if (!lesson || lesson.status !== 'AGENDADA' || isMutating) return
    setEditLoading(true)
    setActionError(null)
    setActionMessage(null)
    try {
      const payload: { observacoes?: string | null } = {}
      const nextObs = editObservacoes.trim() ? editObservacoes.trim() : null
      const currentObs = lesson.observacoes?.trim() ? lesson.observacoes.trim() : null
      if (nextObs !== currentObs) {
        payload.observacoes = nextObs
      }
      if (Object.keys(payload).length === 0) {
        setActionMessage('Nenhuma alteração para salvar.')
        setEditOpen(false)
        return
      }
      const updated = await patchAula(lesson.id, payload)
      setLesson((current) =>
        current
          ? { ...current, ...updated, alunoNome: current.alunoNome, modalidade: current.modalidade }
          : current,
      )
      setActionMessage('Aula atualizada com sucesso.')
      setEditOpen(false)
      onLessonMutated?.()
      await loadDetails(undefined, true)
    } catch (err) {
      setActionError(getActionError(err, 'Não foi possível editar a aula.'))
    } finally {
      setEditLoading(false)
    }
  }

  async function handleRescheduleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!lesson || lesson.status !== 'AGENDADA' || isMutating) return
    if (!rescheduleDate || !rescheduleInicio || !rescheduleFim) {
      setActionError('Informe data, horário de início e fim para remarcar.')
      return
    }
    const inicioEm = toLocalDateTimeRFC3339(rescheduleDate, rescheduleInicio)
    const fimEm = toLocalDateTimeRFC3339(rescheduleDate, rescheduleFim)
    if (!(new Date(inicioEm).getTime() < new Date(fimEm).getTime())) {
      setActionError('O horário de fim deve ser depois do início.')
      return
    }
    setRescheduleLoading(true)
    setActionError(null)
    setActionMessage(null)
    try {
      const updated = await rescheduleAula(lesson.id, { inicioEm, fimEm })
      setLesson((current) =>
        current
          ? { ...current, ...updated, alunoNome: current.alunoNome, modalidade: current.modalidade }
          : current,
      )
      setActionMessage('Aula remarcada com sucesso.')
      setRescheduleOpen(false)
      onLessonMutated?.()
      await loadDetails(undefined, true)
    } catch (err) {
      setActionError(getActionError(err, 'Não foi possível remarcar a aula.'))
    } finally {
      setRescheduleLoading(false)
    }
  }

  async function handlePreviewCancel() {
    if (!lesson || lesson.status !== 'AGENDADA' || isMutating) return
    setCancelPreviewLoading(true)
    setActionError(null)
    setActionMessage(null)
    try {
      const preview = await previewAulaCancellation(lesson.id)
      setCancelPreview(preview)
      setEditOpen(false)
      setRescheduleOpen(false)
    } catch (err) {
      setActionError(getActionError(err, 'Não foi possível consultar a prévia de cancelamento.'))
    } finally {
      setCancelPreviewLoading(false)
    }
  }

  async function handleConfirmCancel() {
    if (!lesson || lesson.status !== 'AGENDADA' || isMutating) return
    setCancelConfirmLoading(true)
    setActionError(null)
    setActionMessage(null)
    try {
      await cancelAula(lesson.id)
      setCancelPreview(null)
      setActionMessage('Aula cancelada com sucesso.')
      onLessonMutated?.()
      await loadDetails(undefined, true)
    } catch (err) {
      setActionError(getActionError(err, 'Não foi possível cancelar a aula.'))
      // refresh to reflect possible state change between preview and confirmation
      await loadDetails(undefined, true)
    } finally {
      setCancelConfirmLoading(false)
    }
  }

  async function handleStatusChange(next: AgendaLessonStatus) {
    if (!lesson || isMutating) return
    setStatusLoading(next)
    setActionError(null)
    setActionMessage(null)
    try {
      const updated = await updateAulaStatus(lesson.id, {
        status: next as 'AGENDADA' | 'DADA' | 'FALTA',
      })
      setLesson((current) =>
        current
          ? { ...current, ...updated, alunoNome: current.alunoNome, modalidade: current.modalidade }
          : current,
      )
      setActionMessage(`Situação da aula alterada para ${LESSON_STATUS_LABELS[next]}.`)
      onLessonMutated?.()
      await loadDetails(undefined, true)
    } catch (err) {
      setActionError(getActionError(err, 'Não foi possível mudar a situação da aula.'))
      await loadDetails(undefined, true)
    } finally {
      setStatusLoading(null)
    }
  }

  const statusActions: AgendaLessonStatus[] = (() => {
    if (!lesson) return []
    if (lesson.status === 'AGENDADA') return ['DADA', 'FALTA']
    if (lesson.status === 'DADA') return ['AGENDADA', 'FALTA']
    if (lesson.status === 'FALTA') return ['AGENDADA', 'DADA']
    return []
  })()

  return (
    <aside aria-labelledby="detalhes-aula-titulo" className="card p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h3 id="detalhes-aula-titulo" className="text-lg font-semibold">
            Detalhes da aula
          </h3>
          <p className="text-sm text-[var(--muted)]">Informações e ações da aula selecionada.</p>
        </div>
        <Button ref={closeRef} variant="secondary" onClick={requestClose}>
          Fechar detalhes
        </Button>
      </div>

      <div className="mt-4 space-y-4" aria-live="polite">
        {isLoading ? (
          <p className="text-sm text-[var(--muted)]">Carregando detalhes da aula...</p>
        ) : null}

        {!isLoading && errorInfo ? (
          <Notice variant="error" title={errorInfo.title}>
            {errorInfo.message}
          </Notice>
        ) : null}

        {actionMessage ? <Notice variant="success" title={actionMessage} /> : null}
        {actionError ? (
          <Notice variant="error" title="Ação não concluída">
            {actionError}
          </Notice>
        ) : null}

        {!isLoading && !error && lesson ? (
          <>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                  Aluno
                </dt>
                <dd className="mt-1 text-sm text-[var(--ink)]">{lesson.alunoNome}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                  Modalidade
                </dt>
                <dd className="mt-1 text-sm text-[var(--ink)]">{lesson.modalidade}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                  Início
                </dt>
                <dd className="mt-1 text-sm text-[var(--ink)]">
                  {formatDateTime(lesson.inicioEm)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                  Fim
                </dt>
                <dd className="mt-1 text-sm text-[var(--ink)]">{formatDateTime(lesson.fimEm)}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                  Horário
                </dt>
                <dd className="mt-1 text-sm text-[var(--ink)]">{formatLessonTimeRange(lesson)}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                  Situação
                </dt>
                <dd className="mt-1">
                  <Badge variant={LESSON_STATUS_VARIANTS[lesson.status]}>
                    {LESSON_STATUS_LABELS[lesson.status]}
                  </Badge>
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                  Observações
                </dt>
                <dd className="mt-1 text-sm text-[var(--ink)]">
                  {lesson.observacoes?.trim() || 'Sem observações.'}
                </dd>
              </div>
            </dl>

            {canMutate ? (
              <div className="space-y-4 border-t border-[var(--border)] pt-4">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[var(--ink)]">Ações</p>
                  <div className="flex flex-wrap gap-2">
                    {lesson.status === 'AGENDADA' ? (
                      <>
                        <Button variant="secondary" onClick={openEdit} disabled={isMutating}>
                          Editar aula
                        </Button>
                        <Button variant="secondary" onClick={openReschedule} disabled={isMutating}>
                          Remarcar
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => void handlePreviewCancel()}
                          disabled={isMutating}
                          loading={cancelPreviewLoading}
                        >
                          Cancelar aula
                        </Button>
                      </>
                    ) : null}
                    {lesson.status === 'CANCELADA' ? (
                      <Button
                        variant="secondary"
                        onClick={() => onRequestReposicao?.(lesson)}
                        disabled={isMutating}
                      >
                        Criar reposição
                      </Button>
                    ) : null}
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    {lesson.status === 'AGENDADA'
                      ? 'Editar muda as observações. Remarcar muda a data e o horário desta mesma aula.'
                      : lesson.status === 'CANCELADA'
                        ? 'Aula cancelada. Você pode criar uma nova aula de reposição sem vínculo com a original.'
                        : 'Só é possível editar, remarcar ou cancelar aulas agendadas.'}
                  </p>
                </div>

                {statusActions.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-[var(--ink)]">Mudar situação</p>
                    <div className="flex flex-wrap gap-2">
                      {statusActions.map((next) => (
                        <Button
                          key={next}
                          variant="secondary"
                          onClick={() => void handleStatusChange(next)}
                          loading={statusLoading === next}
                          disabled={isMutating}
                        >
                          {next === 'AGENDADA'
                            ? 'Desfazer para agendada'
                            : next === 'DADA'
                              ? 'Marcar como dada'
                              : 'Marcar como falta'}
                        </Button>
                      ))}
                    </div>
                    <p className="text-xs text-[var(--muted)]">
                      Algumas mudanças só são possíveis depois que a aula começa.
                    </p>
                  </div>
                ) : null}

                {editOpen ? (
                  <form
                    className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-4"
                    onSubmit={handleEditSubmit}
                  >
                    <h4 className="text-base font-semibold">Editar aula</h4>
                    <p className="text-sm text-[var(--muted)]">
                      Aqui você muda apenas as observações.
                    </p>
                    <p className="text-sm text-[var(--muted)]">O aluno, a modalidade e a contratação desta aula não podem ser trocados.</p>
                    <label className="field-label" htmlFor="edit-obs">
                      Observações
                    </label>
                    <textarea
                      id="edit-obs"
                      className="input min-h-[96px]"
                      value={editObservacoes}
                      onChange={(e) => setEditObservacoes(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" loading={editLoading} disabled={isMutating}>
                        Salvar edição
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setEditOpen(false)}
                        disabled={editLoading}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                ) : null}

                {rescheduleOpen ? (
                  <form
                    className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-4"
                    onSubmit={handleRescheduleSubmit}
                  >
                    <h4 className="text-base font-semibold">Remarcar aula</h4>
                    <p className="text-sm text-[var(--muted)]">
                      A aula continua a mesma, em nova data. Se houver cobrança pendente ligada a
                      ela, o vencimento também é ajustado.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="field-label" htmlFor="remarcar-data">
                          Data
                        </label>
                        <input
                          id="remarcar-data"
                          className="input"
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="remarcar-inicio">
                          Início
                        </label>
                        <input
                          id="remarcar-inicio"
                          className="input"
                          type="time"
                          value={rescheduleInicio}
                          onChange={(e) => setRescheduleInicio(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="remarcar-fim">
                          Fim
                        </label>
                        <input
                          id="remarcar-fim"
                          className="input"
                          type="time"
                          value={rescheduleFim}
                          onChange={(e) => setRescheduleFim(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" loading={rescheduleLoading} disabled={isMutating}>
                        Confirmar remarcação
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setRescheduleOpen(false)}
                        disabled={rescheduleLoading}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                ) : null}

                {cancelPreview ? (
                  <section className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-4">
                    <h4 className="text-base font-semibold">Prévia de cancelamento</h4>
                    <p className="text-sm text-[var(--muted)]">
                      O cancelamento é definitivo. Confira abaixo o que será afetado antes de confirmar.
                    </p>
                    <dl className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                          Situação atual
                        </dt>
                        <dd className="text-sm text-[var(--ink)]">
                          {LESSON_STATUS_LABELS[cancelPreview.status]}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                          Cobrança vinculada
                        </dt>
                        <dd className="text-sm text-[var(--ink)]">
                          {cancelPreview.cobranca
                            ? `${COBRANCA_LABELS[cancelPreview.cobranca.status] ?? cancelPreview.cobranca.status} - ${formatCurrency(cancelPreview.cobranca.valor)} - vencimento ${formatCivilDate(cancelPreview.cobranca.vencimentoEm)}`
                            : 'Nenhuma cobrança vinculada'}
                        </dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="danger"
                        onClick={() => void handleConfirmCancel()}
                        loading={cancelConfirmLoading}
                        disabled={isMutating}
                      >
                        Confirmar cancelamento
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setCancelPreview(null)}
                        disabled={cancelConfirmLoading}
                      >
                        Voltar
                      </Button>
                    </div>
                  </section>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </aside>
  )
}
