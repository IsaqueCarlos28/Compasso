import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, Input, Notice, Table, TableBody, TableHead, TableRow, Td, Th } from '../../../components/ui'
import { triggerDownload } from '../../../utils/download'
import { useCobrancaResumo } from '../hooks/useCobrancaResumo'
import { useCobrancas } from '../hooks/useCobrancas'
import { baixarCobranca, cancelarCobranca, exportarCobrancasCsv } from '../services/financeiroApi'
import type { CobrancaApi, StatusCobranca } from '../types'
import { getApiErrorMessage, getApiFieldErrors } from '../utils/errors'
import { formatCurrency, formatDate } from '../utils/format'
import { getValidRetryAfterSeconds, isSensitiveReauthLockout } from '../../../services/api/errors'
import { useSensitiveCooldown } from '../../../app/providers/sensitiveCooldownContext'

const STATUS_OPTIONS: Array<{ value: '' | StatusCobranca; label: string }> = [
  { value: '', label: 'Todos os status' },
  { value: 'PENDENTE', label: 'Pendente' },
  { value: 'PAGO', label: 'Pago' },
  { value: 'CANCELADO', label: 'Cancelado' },
]

const statusLabel: Record<StatusCobranca, string> = {
  PENDENTE: 'Pendente',
  PAGO: 'Pago',
  CANCELADO: 'Cancelado',
}

const situacaoLabel: Record<string, string> = {
  PENDENTE: 'Pendente',
  EM_ATRASO: 'Em atraso',
  PAGO: 'Pago',
  CANCELADO: 'Cancelado',
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function statusVariant(status: StatusCobranca): 'warning' | 'success' | 'neutral' {
  if (status === 'PAGO') return 'success'
  if (status === 'PENDENTE') return 'warning'
  return 'neutral'
}

function situacaoVariant(situacao: string | undefined, status: StatusCobranca): 'warning' | 'success' | 'neutral' | 'error' {
  const value = situacao ?? status
  if (value === 'PAGO') return 'success'
  if (value === 'EM_ATRASO') return 'error'
  if (value === 'PENDENTE') return 'warning'
  return 'neutral'
}

function currentMonth(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function FinanceiroPage() {
  const { bloqueado, mensagem, ativarCooldownSensivel } = useSensitiveCooldown()
  const [page, setPage] = useState(0)
  const [mesFiltro, setMesFiltro] = useState('')
  const [statusFiltro, setStatusFiltro] = useState<'' | StatusCobranca>('')
  const [alunoIdFiltro, setAlunoIdFiltro] = useState('')
  const [alunoIdFiltroError, setAlunoIdFiltroError] = useState<string | null>(null)
  const [appliedFilters, setAppliedFilters] = useState<{ mes?: string; status?: StatusCobranca; alunoId?: string }>({})
  const [resumoMes, setResumoMes] = useState(currentMonth())

  const params = useMemo(
    () => ({ ...appliedFilters, page, size: 20 }),
    [appliedFilters, page],
  )
  const { data, isLoading, isRefreshing, error, refetch } = useCobrancas(params)
  const {
    data: resumo,
    isLoading: isResumoLoading,
    isRefreshing: isResumoRefreshing,
    error: resumoError,
    refetch: refetchResumo,
  } = useCobrancaResumo(resumoMes)

  const [notice, setNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [baixaTarget, setBaixaTarget] = useState<CobrancaApi | null>(null)
  const [baixaRecebidoEm, setBaixaRecebidoEm] = useState('')
  const [baixaFormaPagamento, setBaixaFormaPagamento] = useState('')
  const [baixaFieldErrors, setBaixaFieldErrors] = useState<Record<string, string>>({})
  const [baixaSubmitting, setBaixaSubmitting] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<CobrancaApi | null>(null)
  const [cancelSubmitting, setCancelSubmitting] = useState(false)

  const [showExport, setShowExport] = useState(false)
  const [exportMes, setExportMes] = useState(currentMonth())
  const [exportSenha, setExportSenha] = useState('')
  const [exportFieldErrors, setExportFieldErrors] = useState<Record<string, string>>({})
  const [exportSubmitting, setExportSubmitting] = useState(false)

  const baixaRef = useRef<HTMLFormElement | null>(null)
  const cancelRef = useRef<HTMLDivElement | null>(null)
  const exportRef = useRef<HTMLFormElement | null>(null)

  useEffect(() => {
    if (baixaTarget) baixaRef.current?.focus()
  }, [baixaTarget])

  useEffect(() => {
    if (cancelTarget) cancelRef.current?.focus()
  }, [cancelTarget])

  useEffect(() => {
    if (showExport) exportRef.current?.focus()
  }, [showExport])

  function resetMessages() {
    setNotice(null)
    setActionError(null)
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const alunoIdTrimmed = alunoIdFiltro.trim()
    if (alunoIdTrimmed && !UUID_REGEX.test(alunoIdTrimmed)) {
      setAlunoIdFiltroError('Informe um ID de aluno válido no formato UUID.')
      return
    }
    setAlunoIdFiltroError(null)
    setPage(0)
    setAppliedFilters({
      mes: mesFiltro || undefined,
      status: statusFiltro || undefined,
      alunoId: alunoIdTrimmed || undefined,
    })
  }

  function clearFilters() {
    setMesFiltro('')
    setStatusFiltro('')
    setAlunoIdFiltro('')
    setAlunoIdFiltroError(null)
    setPage(0)
    setAppliedFilters({})
  }

  function openBaixa(cobranca: CobrancaApi) {
    resetMessages()
    setCancelTarget(null)
    setShowExport(false)
    setExportSenha('')
    setExportFieldErrors({})
    setBaixaTarget(cobranca)
    setBaixaRecebidoEm(cobranca.recebidoEm ?? '')
    setBaixaFormaPagamento(cobranca.formaPagamento ?? '')
    setBaixaFieldErrors({})
  }

  function closeBaixa() {
    setBaixaTarget(null)
    setBaixaRecebidoEm('')
    setBaixaFormaPagamento('')
    setBaixaFieldErrors({})
  }

  async function handleBaixa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!baixaTarget) return
    resetMessages()
    const fieldErrors: Record<string, string> = {}
    if (!baixaRecebidoEm) fieldErrors.recebidoEm = 'Informe a data de recebimento.'
    if (baixaFormaPagamento.length > 30) fieldErrors.formaPagamento = 'Forma de pagamento deve ter no máximo 30 caracteres.'
    if (Object.keys(fieldErrors).length > 0) {
      setBaixaFieldErrors(fieldErrors)
      return
    }
    setBaixaSubmitting(true)
    setBaixaFieldErrors({})
    try {
      await baixarCobranca(baixaTarget.id, {
        recebidoEm: baixaRecebidoEm,
        formaPagamento: baixaFormaPagamento.trim() ? baixaFormaPagamento.trim() : null,
      })
      setNotice('Baixa registrada com sucesso.')
      closeBaixa()
      refetch()
      refetchResumo()
    } catch (err) {
      const apiFieldErrors = getApiFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) setBaixaFieldErrors(apiFieldErrors)
      setActionError(getApiErrorMessage(err, 'Não foi possível registrar a baixa da cobrança.'))
    } finally {
      setBaixaSubmitting(false)
    }
  }

  function openCancel(cobranca: CobrancaApi) {
    resetMessages()
    setBaixaTarget(null)
    setBaixaRecebidoEm('')
    setBaixaFormaPagamento('')
    setBaixaFieldErrors({})
    setShowExport(false)
    setExportSenha('')
    setExportFieldErrors({})
    setCancelTarget(cobranca)
  }

  async function handleCancel() {
    if (!cancelTarget) return
    resetMessages()
    setCancelSubmitting(true)
    try {
      await cancelarCobranca(cancelTarget.id)
      setNotice('Cobrança cancelada com sucesso.')
      setCancelTarget(null)
      refetch()
      refetchResumo()
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Não foi possível cancelar a cobrança.'))
    } finally {
      setCancelSubmitting(false)
    }
  }

  async function handleExport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (bloqueado) return
    resetMessages()
    const fieldErrors: Record<string, string> = {}
    if (!exportMes) fieldErrors.mes = 'Selecione o mês de referência.'
    if (!exportSenha) fieldErrors.senha = 'Informe sua senha para confirmar a exportação.'
    if (Object.keys(fieldErrors).length > 0) {
      setExportFieldErrors(fieldErrors)
      return
    }
    setExportSubmitting(true)
    setExportFieldErrors({})
    try {
      const { blob, filename } = await exportarCobrancasCsv({ mes: exportMes, senha: exportSenha })
      triggerDownload(blob, filename ?? `cobrancas-${exportMes}.csv`)
      setNotice('Exportação concluída. Verifique o arquivo baixado.')
      setExportSenha('')
      setShowExport(false)
    } catch (err) {
      if (isSensitiveReauthLockout(err)) {
        const seconds = getValidRetryAfterSeconds(err)
        ativarCooldownSensivel(seconds)
        if (seconds === null) setActionError(getApiErrorMessage(err, 'Não foi possível exportar as cobranças.'))
      } else {
        const apiFieldErrors = getApiFieldErrors(err)
        if (Object.keys(apiFieldErrors).length > 0) setExportFieldErrors(apiFieldErrors)
        setActionError(getApiErrorMessage(err, 'Não foi possível exportar as cobranças.'))
      }
    } finally {
      setExportSubmitting(false)
    }
  }

  function renderResumoCard() {
    return (
      <Card
        title="Resumo mensal"
        description="Indicadores agregados do mês de referência. Valores calculados pelo backend."
        actions={isResumoRefreshing ? <span className="text-sm text-[var(--muted)]">Atualizando...</span> : null}
      >
        <div className="space-y-4">
          <div className="max-w-xs">
            <Input
              label="Mês do resumo"
              type="month"
              value={resumoMes}
              onChange={(e) => setResumoMes(e.target.value || currentMonth())}
            />
          </div>

          {isResumoLoading && !resumo ? <p className="text-sm text-[var(--muted)]" role="status">Carregando resumo...</p> : null}

          {resumoError && !resumo ? (
            <Notice variant="error" live="polite" title="Erro ao carregar resumo">
              <p>{getApiErrorMessage(resumoError, 'Não foi possível carregar o resumo mensal.')}</p>
              <div className="mt-3"><Button variant="secondary" onClick={refetchResumo}>Tentar novamente</Button></div>
            </Notice>
          ) : null}

          {resumoError && resumo ? (
            <Notice variant="error" live="polite" title="Não foi possível atualizar o resumo">
              <p>{getApiErrorMessage(resumoError, 'Não foi possível atualizar o resumo mensal.')}</p>
              <p className="mt-1">Os dados exibidos podem estar desatualizados.</p>
              <div className="mt-3"><Button variant="secondary" onClick={refetchResumo}>Tentar novamente</Button></div>
            </Notice>
          ) : null}

          {resumo ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-[var(--border)] p-4">
                  <p className="text-sm font-semibold text-[var(--muted)]">Total recebido no mês</p>
                  <p className="mt-1 text-2xl font-semibold text-[var(--ink)]">{formatCurrency(resumo.totalRecebido)}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-4">
                  <p className="text-sm font-semibold text-[var(--muted)]">Cobranças em atraso (geral)</p>
                  <p className="mt-1 text-2xl font-semibold text-[var(--ink)]">{resumo.quantidadeCobrancasEmAtraso}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Total atual do professor, sem limitar pelo mês selecionado.</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">Distribuição por vencimento no mês</p>
                <p className="text-sm text-[var(--muted)]">Cobranças com vencimento no mês selecionado, por situação atual. Canceladas não entram na distribuição.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {([
                    ['pago', 'Pago', resumo.distribuicaoVencimento.pago],
                    ['pendente', 'Pendente', resumo.distribuicaoVencimento.pendente],
                    ['emAtraso', 'Em atraso', resumo.distribuicaoVencimento.emAtraso],
                  ] as const).map(([key, label, item]) => (
                    <div key={key} className="rounded-xl border border-[var(--border)] p-4">
                      <p className="text-sm font-semibold text-[var(--muted)]">{label}</p>
                      <p className="mt-1 text-lg font-semibold text-[var(--ink)]">{formatCurrency(item.valorTotal)}</p>
                      <p className="text-sm text-[var(--muted)]">{item.quantidade} cobrança(s)</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {renderResumoCard()}

      <Card
        title="Financeiro"
        description="Consulte cobranças, registre baixa, cancele cobranças pendentes e exporte o CSV mensal."
        actions={
          <Button
            variant="secondary"
            disabled={bloqueado}
            onClick={() => {
              resetMessages()
              setShowExport((v) => {
                const next = !v
                if (next) {
                  setBaixaTarget(null)
                  setBaixaRecebidoEm('')
                  setBaixaFormaPagamento('')
                  setBaixaFieldErrors({})
                  setCancelTarget(null)
                }
                setExportFieldErrors({})
                return next
              })
            }}
          >
            Exportar CSV mensal
          </Button>
        }
      >
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto] sm:items-end" onSubmit={applyFilters}>
          <Input
            label="Mês"
            type="month"
            value={mesFiltro}
            onChange={(e) => setMesFiltro(e.target.value)}
          />
          <div>
            <label className="field-label" htmlFor="cobranca-status-filtro">Status</label>
            <select
              id="cobranca-status-filtro"
              className="input"
              value={statusFiltro}
              onChange={(e) => setStatusFiltro(e.target.value as '' | StatusCobranca)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <Input
            label="ID do aluno (opcional)"
            value={alunoIdFiltro}
            onChange={(e) => {
              setAlunoIdFiltro(e.target.value)
              if (alunoIdFiltroError) setAlunoIdFiltroError(null)
            }}
            placeholder="UUID do aluno"
            error={alunoIdFiltroError ?? undefined}
          />
          <Button type="submit" variant="secondary">Filtrar</Button>
          <Button type="button" variant="ghost" onClick={clearFilters}>Limpar</Button>
        </form>
      </Card>

      {showExport ? (
        <Card title="Exportar cobranças pagas (N3)" description="Confirme sua senha para baixar o CSV do mês selecionado. O arquivo pode conter dados pessoais.">
          <form ref={exportRef} tabIndex={-1} className="space-y-3 max-w-md focus:outline-none" onSubmit={handleExport} noValidate>
            <Input
              label="Mês de referência"
              type="month"
              value={exportMes}
              onChange={(e) => setExportMes(e.target.value)}
              error={exportFieldErrors.mes}
              required
            />
            <Input
              label="Senha atual"
              type="password"
              autoComplete="current-password"
              value={exportSenha}
              onChange={(e) => setExportSenha(e.target.value)}
              error={exportFieldErrors.senha}
              required
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={exportSubmitting} disabled={exportSubmitting || bloqueado}>
                {bloqueado ? 'Aguarde para tentar novamente' : 'Exportar CSV'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => { setShowExport(false); setExportSenha(''); setExportFieldErrors({}); }} disabled={exportSubmitting || bloqueado}>Cancelar</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {notice ? <Notice variant="success" live="polite" title="Sucesso">{notice}</Notice> : null}
      {bloqueado && mensagem ? (
        <Notice variant="error" live="polite" title="Erro na operação">{mensagem}</Notice>
      ) : null}
      {!bloqueado && actionError ? <Notice variant="error" live="polite" title="Erro na operação">{actionError}</Notice> : null}

      {baixaTarget ? (
        <Card title="Registrar baixa" description={`Cobrança ${baixaTarget.id} — ${formatCurrency(baixaTarget.valor)} — vencimento ${formatDate(baixaTarget.vencimentoEm)}.`}>
          <form ref={baixaRef} tabIndex={-1} className="space-y-3 max-w-xl focus:outline-none" onSubmit={handleBaixa} noValidate>
            <p className="text-sm text-[var(--muted)]">
              A baixa é identificada pelo ID da cobrança. Confirme os dados antes de registrar.
            </p>
            <Input
              label="Data de recebimento"
              type="date"
              value={baixaRecebidoEm}
              onChange={(e) => setBaixaRecebidoEm(e.target.value)}
              error={baixaFieldErrors.recebidoEm}
              required
            />
            <Input
              label="Forma de pagamento (opcional)"
              value={baixaFormaPagamento}
              onChange={(e) => setBaixaFormaPagamento(e.target.value)}
              maxLength={30}
              error={baixaFieldErrors.formaPagamento}
              helpText="Máximo 30 caracteres."
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={baixaSubmitting} disabled={baixaSubmitting}>Confirmar baixa</Button>
              <Button type="button" variant="secondary" onClick={closeBaixa} disabled={baixaSubmitting}>Cancelar</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {cancelTarget ? (
        <Card title="Cancelar cobrança" description={`Cobrança ${cancelTarget.id} — ${formatCurrency(cancelTarget.valor)}.`}>
          <div ref={cancelRef} tabIndex={-1} className="space-y-3 focus:outline-none" role="alertdialog" aria-label="Confirmar cancelamento de cobrança">
            <p className="text-sm text-[var(--muted)]">
              O cancelamento é definitivo e só é permitido quando a cobrança está pendente e as regras de negócio permitem. A cobrança é identificada pelo ID.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" onClick={() => void handleCancel()} loading={cancelSubmitting} disabled={cancelSubmitting}>Confirmar cancelamento</Button>
              <Button variant="secondary" onClick={() => setCancelTarget(null)} disabled={cancelSubmitting}>Voltar</Button>
            </div>
          </div>
        </Card>
      ) : null}

      <Card title="Cobranças" description={data ? `${data.totalElements} cobrança(s) encontrada(s).` : 'Consulta de cobranças por contrato.'}>
        {isLoading && !data ? <p className="text-sm text-[var(--muted)]" role="status">Carregando cobranças...</p> : null}
        {error ? (
          <Notice variant="error" live="polite" title="Erro ao carregar cobranças">
            <p>{getApiErrorMessage(error, 'Não foi possível carregar as cobranças.')}</p>
            <div className="mt-3"><Button variant="secondary" onClick={refetch}>Tentar novamente</Button></div>
          </Notice>
        ) : null}
        {!error && data && data.content.length === 0 ? (
          <Notice variant="info" title="Nenhuma cobrança encontrada">Ajuste os filtros ou verifique se há cobranças no período.</Notice>
        ) : null}
        {!error && data && data.content.length > 0 ? (
          <>
            {isRefreshing ? <p className="text-sm text-[var(--muted)] mb-3" role="status">Atualizando cobranças...</p> : null}
            <Table caption="Cobranças financeiras">
              <TableHead>
                <TableRow>
                  <Th>Vencimento</Th>
                  <Th>Aluno</Th>
                  <Th>Valor</Th>
                  <Th>Status</Th>
                  <Th>Situação</Th>
                  <Th>Recebido em</Th>
                  <Th>Forma pgto.</Th>
                  <Th>Ações</Th>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.content.map((cobranca) => {
                  const isPendente = cobranca.status === 'PENDENTE'
                  return (
                    <TableRow key={cobranca.id}>
                      <Td>{formatDate(cobranca.vencimentoEm)}</Td>
                      <Td>
                        <Link className="font-bold text-[var(--link)] underline" to={`/app/alunos/${cobranca.alunoId}`}>
                          Ver aluno
                        </Link>
                        <div className="text-xs text-[var(--muted)] break-all">{cobranca.id}</div>
                      </Td>
                      <Td>{formatCurrency(cobranca.valor)}</Td>
                      <Td><Badge variant={statusVariant(cobranca.status)}>{statusLabel[cobranca.status]}</Badge></Td>
                      <Td>
                        <Badge variant={situacaoVariant(cobranca.situacao, cobranca.status)}>
                          {situacaoLabel[cobranca.situacao ?? cobranca.status] ?? (cobranca.situacao ?? cobranca.status)}
                        </Badge>
                      </Td>
                      <Td>{formatDate(cobranca.recebidoEm)}</Td>
                      <Td>{cobranca.formaPagamento ?? '—'}</Td>
                      <Td>
                        <div className="flex flex-wrap gap-2">
                          {isPendente ? (
                            <>
                              <Button variant="secondary" onClick={() => openBaixa(cobranca)} disabled={baixaSubmitting || cancelSubmitting} aria-label={`Baixar cobrança ${cobranca.id}`}>Baixar</Button>
                              <Button variant="danger" onClick={() => openCancel(cobranca)} disabled={baixaSubmitting || cancelSubmitting} aria-label={`Cancelar cobrança ${cobranca.id}`}>Cancelar</Button>
                            </>
                          ) : (
                            <span className="text-sm text-[var(--muted)]">—</span>
                          )}
                        </div>
                      </Td>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--muted)]">Página {data.page + 1} de {Math.max(data.totalPages, 1)}</p>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={data.first} onClick={() => setPage((p) => Math.max(0, p - 1))}>Anterior</Button>
                <Button variant="secondary" disabled={data.last} onClick={() => setPage((p) => p + 1)}>Próxima</Button>
              </div>
            </div>
          </>
        ) : null}
      </Card>
    </div>
  )
}
