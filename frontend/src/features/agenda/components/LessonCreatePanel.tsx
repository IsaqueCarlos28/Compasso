import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button, Input, Notice } from '../../../components/ui'
import { getRateLimitMessage } from '../../../services/api/errors'
import type { ApiError } from '../../../types/api'
import { listPlanosAluno } from '../../alunos/services/alunosApi'
import type { PlanoApi } from '../../alunos/types/api'
import {
  createAulas,
  listAlunos,
  previewAulaCreation,
} from '../services/agendaApi'
import type {
  AlunoResumoApi,
  AulaCreateApi,
  AulaCreationPreviewApi,
  AulaCreationResultApi,
} from '../types/api'
import { addMinutesToTime, toLocalDateTimeRFC3339 } from '../utils/period'

interface LessonCreatePanelProps {
  initialDate: string
  onClose: () => void
  onCreated: () => void
  initialAluno?: AlunoResumoApi | null
  initialPlanoId?: string | null
  title?: string
  description?: string
}

interface FormErrors {
  alunoId?: string
  planoId?: string
  data?: string
  inicio?: string
  fim?: string
  repetirAte?: string
  form?: string
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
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

function formatDate(value: string): string {
  const [year, month, day] = value.split('-')
  if (!year || !month || !day) return value
  return `${day}/${month}/${year}`
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true
  const message = (error as { message?: unknown } | null)?.message
  return typeof message === 'string' && /failed to fetch|networkerror|load failed/i.test(message)
}

function getErrorMessage(error: unknown): string {
  const apiError = error as Partial<ApiError> | null
  const status = apiError?.status
  if (status === 409)
    return (
      apiError?.problem?.detail ??
      apiError?.problem?.title ??
      'Conflito ao processar a aula. Atualize os dados e tente novamente.'
    )
  if (status === 422)
    return (
      apiError?.problem?.detail ??
      apiError?.problem?.title ??
      'A operação não pôde ser concluída. Revise os dados e tente novamente.'
    )
  if (status === 429)
    return getRateLimitMessage(
      apiError,
      'Muitas solicitações em pouco tempo. Aguarde antes de tentar novamente.',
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
  return 'Não foi possível concluir a operação. Tente novamente.'
}

function buildPayload(form: {
  alunoId: string
  planoId: string
  data: string
  inicio: string
  fim: string
  observacoes: string
  repetirSemanalmente: boolean
  repetirAte: string
}): AulaCreateApi {
  return {
    alunoId: form.alunoId,
    planoId: form.planoId,
    inicioEm: toLocalDateTimeRFC3339(form.data, form.inicio),
    fimEm: toLocalDateTimeRFC3339(form.data, form.fim),
    observacoes: form.observacoes.trim() ? form.observacoes.trim() : null,
    repetirSemanalmente: form.repetirSemanalmente ? { ate: form.repetirAte } : null,
  }
}

function isSamePayload(a: AulaCreateApi | null, b: AulaCreateApi | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function validate(form: {
  alunoId: string
  planoId: string
  data: string
  inicio: string
  fim: string
  repetirSemanalmente: boolean
  repetirAte: string
}): FormErrors {
  const errors: FormErrors = {}
  if (!form.alunoId) errors.alunoId = 'Selecione um aluno ativo.'
  if (!form.planoId) errors.planoId = 'Selecione uma contratação ativa.'
  if (!form.data) errors.data = 'Informe a data da aula.'
  if (!form.inicio) errors.inicio = 'Informe o horário de início.'
  if (!form.fim) errors.fim = 'Informe o horário de fim.'
  if (form.data && form.inicio && form.fim) {
    const inicio = toLocalDateTimeRFC3339(form.data, form.inicio)
    const fim = toLocalDateTimeRFC3339(form.data, form.fim)
    if (!(new Date(inicio).getTime() < new Date(fim).getTime())) {
      errors.fim = 'O horário de fim deve ser posterior ao início.'
    }
  }
  if (form.repetirSemanalmente) {
    if (!form.repetirAte) {
      errors.repetirAte = 'Informe a data final da repetição.'
    } else if (form.data && form.repetirAte < form.data) {
      errors.repetirAte = 'A data final deve ser igual ou posterior à data da aula.'
    }
  }
  return errors
}

function planoLabel(plano: PlanoApi): string {
  const modalidade = plano.modalidadeNome
  const freqRaw = plano.frequenciaCobranca ?? plano.periodicidade
  const freq = freqRaw === 'MENSAL' ? 'Mensal' : freqRaw === 'POR_AULA' ? 'Por aula' : 'Frequência não informada'
  const status = plano.status === 'ATIVO' ? 'ativa' : 'encerrada'
  const base = modalidade ? `${modalidade} • ${freq}` : `Contratação ${freq}`
  return `${base} (${status})`
}

export function LessonCreatePanel({
  initialDate,
  onClose,
  onCreated,
  initialAluno = null,
  initialPlanoId = null,
  title = 'Criar aula ou série semanal',
  description = 'Preencha os dados, gere a prévia e confirme a criação.',
}: LessonCreatePanelProps) {
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const [alunoId, setAlunoId] = useState(initialAluno?.id ?? '')
  const [planoId, setPlanoId] = useState(initialPlanoId ?? '')
  const [data, setData] = useState(initialDate)
  const [inicio, setInicio] = useState('09:00')
  const [fim, setFim] = useState('10:00')
  const [observacoes, setObservacoes] = useState('')
  const [repetirSemanalmente, setRepetirSemanalmente] = useState(false)
  const [repetirAte, setRepetirAte] = useState(initialDate)

  const [alunos, setAlunos] = useState<AlunoResumoApi[]>([])
  const [alunosPage, setAlunosPage] = useState(0)
  const [alunosLast, setAlunosLast] = useState(true)
  const [alunosLoading, setAlunosLoading] = useState(true)
  const [alunosError, setAlunosError] = useState<string | null>(null)
  const [alunoBusca, setAlunoBusca] = useState('')
  const [alunoBuscaAplicada, setAlunoBuscaAplicada] = useState('')
  const alunosRequestRef = useRef(0)

  const [planos, setPlanos] = useState<PlanoApi[]>([])
  const [planosLoading, setPlanosLoading] = useState(false)
  const [planosError, setPlanosError] = useState<string | null>(null)

  const [errors, setErrors] = useState<FormErrors>({})
  const [preview, setPreview] = useState<AulaCreationPreviewApi | null>(null)
  const [previewPayload, setPreviewPayload] = useState<AulaCreateApi | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)

  const [confirmLoading, setConfirmLoading] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [result, setResult] = useState<AulaCreationResultApi | null>(null)

  const currentPayload = buildPayload({
    alunoId,
    planoId,
    data,
    inicio,
    fim,
    observacoes,
    repetirSemanalmente,
    repetirAte,
  })
  const previewIsValid = !!preview && isSamePayload(previewPayload, currentPayload)
  const isDirty =
    !result &&
    (alunoId !== (initialAluno?.id ?? '') ||
      planoId !== (initialPlanoId ?? '') ||
      data !== initialDate ||
      inicio !== '09:00' ||
      fim !== '10:00' ||
      observacoes.trim() !== '' ||
      repetirSemanalmente ||
      repetirAte !== initialDate ||
      !!preview)

  function requestClose() {
    if (isDirty && !window.confirm('Existem dados não salvos. Deseja descartar as alterações?')) {
      return
    }
    onClose()
  }

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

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

  const loadAlunos = async (page: number, nome: string, append: boolean) => {
    const requestId = ++alunosRequestRef.current
    setAlunosLoading(true)
    setAlunosError(null)
    try {
      const response = await listAlunos({ page, size: 20, nome: nome || undefined, ativo: true })
      if (requestId !== alunosRequestRef.current) return
      setAlunos((current) => {
        const base = append ? [...current, ...response.content] : response.content
        if (!append && initialAluno && !base.some((a) => a.id === initialAluno.id)) {
          return [initialAluno, ...base]
        }
        return base
      })
      setAlunosPage(response.page)
      setAlunosLast(response.last)
    } catch (err) {
      if (requestId !== alunosRequestRef.current) return
      setAlunosError(getErrorMessage(err))
      if (!append) {
        setAlunos(initialAluno ? [initialAluno] : [])
        setAlunosLast(true)
      }
    } finally {
      if (requestId === alunosRequestRef.current) {
        setAlunosLoading(false)
      }
    }
  }

  useEffect(() => {
    void loadAlunos(0, '', false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    let active = true
    if (!alunoId) {
      setPlanos([])
      setPlanosError(null)
      setPlanosLoading(false)
      return
    }
    setPlanosLoading(true)
    setPlanosError(null)
    async function load() {
      try {
        const items = (await listPlanosAluno(alunoId)) ?? []
        if (!active) return
        setPlanos(items)
        // keep selection only if still present (preserve initial preselection)
        setPlanoId((current) => {
          if (!current) return ''
          if (items.some((p) => p.id === current)) return current
          if (current === initialPlanoId) return current
          return ''
        })
      } catch (err) {
        if (!active) return
        setPlanos([])
        setPlanosError(getErrorMessage(err))
      } finally {
        if (active) setPlanosLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [alunoId, initialPlanoId])

  function invalidatePreview() {
    setPreviewPayload(null)
    setPreviewError(null)
    setConfirmError(null)
  }

  function handleInicioChange(value: string) {
    setInicio(value)
    if (value) {
      const nextFim = addMinutesToTime(value, 60)
      if (nextFim > value) setFim(nextFim)
    }
    invalidatePreview()
    setErrors((current) => ({ ...current, inicio: undefined, fim: undefined }))
  }

  async function handleBuscarAlunos(event?: FormEvent) {
    event?.preventDefault()
    const nome = alunoBusca.trim()
    setAlunoBuscaAplicada(nome)
    setAlunoId('')
    setPlanoId('')
    invalidatePreview()
    await loadAlunos(0, nome, false)
  }

  async function handleCarregarMaisAlunos() {
    await loadAlunos(alunosPage + 1, alunoBuscaAplicada, true)
  }

  async function handlePreview() {
    const nextErrors = validate({
      alunoId,
      planoId,
      data,
      inicio,
      fim,
      repetirSemanalmente,
      repetirAte,
    })
    setErrors(nextErrors)
    setConfirmError(null)
    if (Object.keys(nextErrors).length > 0) {
      setPreview(null)
      setPreviewPayload(null)
      return
    }

    const payload = buildPayload({
      alunoId,
      planoId,
      data,
      inicio,
      fim,
      observacoes,
      repetirSemanalmente,
      repetirAte,
    })
    setPreviewLoading(true)
    setPreviewError(null)
    try {
      const response = await previewAulaCreation(payload)
      setPreview(response)
      setPreviewPayload(payload)
    } catch (err) {
      setPreview(null)
      setPreviewPayload(null)
      setPreviewError(getErrorMessage(err))
    } finally {
      setPreviewLoading(false)
    }
  }

  async function handleConfirm() {
    if (!previewIsValid || !previewPayload || confirmLoading) return
    setConfirmLoading(true)
    setConfirmError(null)
    try {
      const response = await createAulas(previewPayload)
      setResult(response)
      onCreated()
    } catch (err) {
      setConfirmError(getErrorMessage(err))
    } finally {
      setConfirmLoading(false)
    }
  }

  const hasNoAlunos = !alunosLoading && !alunosError && alunos.length === 0
  const planosAtivos = planos.filter((p) => p.status === 'ATIVO')
  const hasNoPlanos = !!alunoId && !planosLoading && !planosError && planosAtivos.length === 0

  return (
    <section aria-labelledby={titleId} className="card p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold tracking-[0.16em] text-[var(--muted)] uppercase">
            Nova aula
          </p>
          <h3 id={titleId} className="text-lg font-semibold">
            {title}
          </h3>
          <p className="text-sm text-[var(--muted)]">{description}</p>
        </div>
        <Button ref={closeRef} variant="secondary" onClick={requestClose}>
          Fechar
        </Button>
      </div>

      {result ? (
        <div className="mt-4 space-y-4" aria-live="polite">
          <Notice variant="success" title="Aula criada com sucesso">
            <p>
              {result.totalCriadas === 1
                ? '1 aula foi criada.'
                : `${result.totalCriadas} aulas foram criadas.`}
            </p>
            <p className="mt-1">
              {result.totalCobrancasPrevistas === 0
                ? 'Nenhuma cobrança prevista foi gerada para esta criação.'
                : `${result.totalCobrancasPrevistas} cobrança(s) prevista(s) foram associadas conforme retorno da API.`}
            </p>
          </Notice>
          <div className="flex flex-wrap gap-2">
            <Button onClick={requestClose}>Voltar para agenda</Button>
          </div>
        </div>
      ) : (
        <form
          className="mt-4 space-y-6"
          onSubmit={(e) => {
            e.preventDefault()
            void handlePreview()
          }}
        >
          <div className="space-y-4">
            <div>
              <label className="field-label" htmlFor={`${titleId}-aluno-busca`}>
                Buscar aluno ativo
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id={`${titleId}-aluno-busca`}
                  className="input"
                  type="search"
                  value={alunoBusca}
                  onChange={(e) => setAlunoBusca(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void handleBuscarAlunos()
                    }
                  }}
                  placeholder="Nome do aluno"
                />
                <Button variant="secondary" type="button" onClick={() => void handleBuscarAlunos()}>
                  Buscar
                </Button>
              </div>
              <p className="help-text">A busca considera apenas alunos ativos.</p>
            </div>

            <div>
              <label className="field-label" htmlFor={`${titleId}-aluno`}>
                Aluno
              </label>
              {alunosLoading && alunos.length === 0 ? (
                <p className="text-sm text-[var(--muted)]" aria-live="polite">
                  Carregando alunos...
                </p>
              ) : null}
              {alunosError ? (
                <div className="space-y-2">
                  <Notice variant="error" title="Erro ao carregar alunos" live="polite">
                    {alunosError}
                  </Notice>
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => void loadAlunos(0, alunoBuscaAplicada, false)}
                  >
                    Tentar novamente
                  </Button>
                </div>
              ) : null}
              {!alunosError ? (
                <>
                  <select
                    id={`${titleId}-aluno`}
                    className="input"
                    value={alunoId}
                    aria-invalid={errors.alunoId ? 'true' : undefined}
                    aria-describedby={errors.alunoId ? `${titleId}-aluno-error` : undefined}
                    onChange={(e) => {
                      setAlunoId(e.target.value)
                      setPlanoId('')
                      setErrors((current) => ({ ...current, alunoId: undefined, planoId: undefined }))
                      invalidatePreview()
                    }}
                    disabled={alunosLoading && alunos.length === 0}
                  >
                    <option value="">Selecione um aluno</option>
                    {alunos.map((aluno) => (
                      <option key={aluno.id} value={aluno.id}>
                        {aluno.nome}
                      </option>
                    ))}
                  </select>
                  {hasNoAlunos ? (
                    <p className="help-text" aria-live="polite">
                      Nenhum aluno ativo encontrado.
                    </p>
                  ) : null}
                  {!alunosLast && !alunosLoading ? (
                    <div className="mt-2">
                      <Button
                        variant="secondary"
                        type="button"
                        onClick={() => void handleCarregarMaisAlunos()}
                      >
                        Carregar mais alunos
                      </Button>
                    </div>
                  ) : null}
                  {alunosLoading && alunos.length > 0 ? (
                    <p className="help-text" aria-live="polite">
                      Carregando mais alunos...
                    </p>
                  ) : null}
                </>
              ) : null}
              {errors.alunoId ? (
                <p id={`${titleId}-aluno-error`} className="error-text" role="status">
                  {errors.alunoId}
                </p>
              ) : null}
            </div>

            <div>
              <label className="field-label" htmlFor={`${titleId}-plano`}>
                Contratação (plano)
              </label>
              {!alunoId ? (
                <p className="help-text">Selecione um aluno para carregar as contratações ativas.</p>
              ) : null}
              {planosLoading ? (
                <p className="text-sm text-[var(--muted)]" aria-live="polite">
                  Carregando contratações...
                </p>
              ) : null}
              {planosError ? (
                <Notice variant="error" title="Erro ao carregar contratações" live="polite">
                  {planosError}
                </Notice>
              ) : null}
              <select
                id={`${titleId}-plano`}
                className="input"
                value={planoId}
                aria-invalid={errors.planoId ? 'true' : undefined}
                aria-describedby={errors.planoId ? `${titleId}-plano-error` : undefined}
                onChange={(e) => {
                  setPlanoId(e.target.value)
                  setErrors((current) => ({ ...current, planoId: undefined }))
                  invalidatePreview()
                }}
                disabled={!alunoId || planosLoading}
              >
                <option value="">{!alunoId ? 'Selecione um aluno primeiro' : 'Selecione uma contratação ativa'}</option>
                {alunoId && !planosError ? planosAtivos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {planoLabel(p)}
                  </option>
                )) : null}
              </select>
              {hasNoPlanos ? (
                <p className="help-text" aria-live="polite">
                  Este aluno não possui contratação ativa. Crie uma contratação antes de agendar.
                </p>
              ) : null}
              {errors.planoId ? (
                <p id={`${titleId}-plano-error`} className="error-text" role="status">
                  {errors.planoId}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Data"
                type="date"
                value={data}
                error={errors.data}
                onChange={(e) => {
                  setData(e.target.value)
                  setErrors((current) => ({ ...current, data: undefined }))
                  invalidatePreview()
                }}
              />
              <Input
                label="Início"
                type="time"
                value={inicio}
                error={errors.inicio}
                onChange={(e) => handleInicioChange(e.target.value)}
              />
              <Input
                label="Fim"
                type="time"
                value={fim}
                error={errors.fim}
                onChange={(e) => {
                  setFim(e.target.value)
                  setErrors((current) => ({ ...current, fim: undefined }))
                  invalidatePreview()
                }}
              />
            </div>

            <div>
              <label className="field-label" htmlFor={`${titleId}-obs`}>
                Observações (opcional)
              </label>
              <textarea
                id={`${titleId}-obs`}
                className="input min-h-[96px]"
                value={observacoes}
                onChange={(e) => {
                  setObservacoes(e.target.value)
                  invalidatePreview()
                }}
              />
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={repetirSemanalmente}
                  onChange={(e) => {
                    setRepetirSemanalmente(e.target.checked)
                    if (e.target.checked && !repetirAte) setRepetirAte(data)
                    setErrors((current) => ({ ...current, repetirAte: undefined }))
                    invalidatePreview()
                  }}
                />
                Repetir semanalmente
              </label>
              {repetirSemanalmente ? (
                <Input
                  label="Repetir até"
                  type="date"
                  value={repetirAte}
                  error={errors.repetirAte}
                  onChange={(e) => {
                    setRepetirAte(e.target.value)
                    setErrors((current) => ({ ...current, repetirAte: undefined }))
                    invalidatePreview()
                  }}
                />
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="secondary" loading={previewLoading}>
              Gerar prévia
            </Button>
          </div>

          {previewError ? (
            <Notice variant="error" title="Não foi possível gerar a prévia" live="polite">
              {previewError}
            </Notice>
          ) : null}

          {preview ? (
            <section
              className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-4"
              aria-live="polite"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-base font-semibold">Prévia da criação</h4>
                {!previewIsValid ? (
                  <span className="text-xs font-semibold text-[var(--warning)]">
                    Prévia desatualizada
                  </span>
                ) : null}
              </div>
              {!previewIsValid ? (
                <Notice variant="warning" title="Dados alterados" live="polite">
                  Os dados do formulário foram alterados. Gere uma nova prévia antes de confirmar.
                </Notice>
              ) : null}
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                    Total de aulas
                  </dt>
                  <dd className="text-sm text-[var(--ink)]">{preview.totalAulas}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                    Cobranças previstas
                  </dt>
                  <dd className="text-sm text-[var(--ink)]">{preview.totalCobrancasPrevistas}</dd>
                </div>
              </dl>
              {preview.cobrancasPrevistas.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[var(--ink)]">
                    Detalhes das cobranças previstas
                  </p>
                  <ul className="space-y-2">
                    {preview.cobrancasPrevistas.map((cobranca, index) => (
                      <li
                        key={`${cobranca.inicioEm}-${cobranca.vencimentoEm}-${index}`}
                        className="rounded-[var(--radius-sm)] bg-[var(--surface-muted)] px-3 py-2 text-sm"
                      >
                        <span className="font-medium">{formatDateTime(cobranca.inicioEm)}</span>
                        <span className="text-[var(--muted)]"> • </span>
                        <span>{formatCurrency(cobranca.valor)}</span>
                        <span className="text-[var(--muted)]"> • vencimento </span>
                        <span>{formatDate(cobranca.vencimentoEm)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-sm text-[var(--muted)]">
                  Nenhuma cobrança prevista para esta criação.
                </p>
              )}

              {confirmError ? (
                <Notice variant="error" title="Não foi possível criar a aula" live="polite">
                  {confirmError}
                </Notice>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => void handleConfirm()}
                  disabled={!previewIsValid}
                  loading={confirmLoading}
                >
                  Confirmar criação
                </Button>
              </div>
            </section>
          ) : null}
        </form>
      )}
    </section>
  )
}
