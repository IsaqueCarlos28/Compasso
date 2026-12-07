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
import { CobrancaBaixaModal } from '../components/CobrancaBaixaModal'
import { CobrancaCancelModal } from '../components/CobrancaCancelModal'

type TabStatus = 'PENDENTE' | 'PAGO' | 'CANCELADO'

const TABS: Array<{ value: TabStatus; label: string; description: string }> = [
  { value: 'PENDENTE', label: 'Em aberto', description: 'Cobranças pendentes (inclui em atraso).' },
  { value: 'PAGO', label: 'Pagas', description: 'Cobranças com pagamento registrado.' },
  { value: 'CANCELADO', label: 'Canceladas', description: 'Cobranças canceladas. Não podem ser reabertas.' },
]

const situacaoLabel: Record<string, string> = {
  PENDENTE: 'Pendente',
  EM_ATRASO: 'Em atraso',
  PAGO: 'Pago',
  CANCELADO: 'Cancelado',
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

function periodLabel(c: CobrancaApi): string {
  if (!c.periodoInicio && !c.periodoFim) return '—'
  return `${formatDate(c.periodoInicio)} a ${formatDate(c.periodoFim)}`
}

export function FinanceiroPage() {
  const { bloqueado, mensagem, ativarCooldownSensivel } = useSensitiveCooldown()
  const [page, setPage] = useState(0)
  const [tab, setTab] = useState<TabStatus>('PENDENTE')
  const [mesFiltro, setMesFiltro] = useState('')
  const [nomeFiltro, setNomeFiltro] = useState('')
  const [appliedFilters, setAppliedFilters] = useState<{ mes?: string; alunoNome?: string; status: TabStatus }>({ status: 'PENDENTE' })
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

  // Restaura o foco ao gatilho ao fechar os modais (WCAG 2.4.3).
  const baixaTriggerRef = useRef<HTMLElement | null>(null)
  const cancelTriggerRef = useRef<HTMLElement | null>(null)

  const [showExport, setShowExport] = useState(false)
  const [exportMes, setExportMes] = useState(currentMonth())
  const [exportSenha, setExportSenha] = useState('')
  const [exportFieldErrors, setExportFieldErrors] = useState<Record<string, string>>({})
  const [exportSubmitting, setExportSubmitting] = useState(false)

  // Keep export month coherent with the visible/selected month filter (PO-08).
  useEffect(() => {
    if (mesFiltro) {
      setExportMes(mesFiltro)
    }
  }, [mesFiltro])

  function resetMessages() {
    setNotice(null)
    setActionError(null)
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(0)
    const nome = nomeFiltro.trim()
    setAppliedFilters({
      mes: mesFiltro || undefined,
      alunoNome: nome || undefined,
      status: tab,
    })
  }

  function clearFilters() {
    setMesFiltro('')
    setNomeFiltro('')
    setPage(0)
    setAppliedFilters({ status: tab })
  }

  function switchTab(next: TabStatus) {
    setTab(next)
    setPage(0)
    const nome = nomeFiltro.trim()
    setAppliedFilters({ mes: mesFiltro || undefined, alunoNome: nome || undefined, status: next })
  }

  function restaurarFoco(ref: { current: HTMLElement | null }) {
    requestAnimationFrame(() => ref.current?.focus())
  }

  function openBaixa(cobranca: CobrancaApi) {
    resetMessages()
    setCancelTarget(null)
    setShowExport(false)
    baixaTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setBaixaTarget(cobranca)
    setBaixaRecebidoEm(cobranca.recebidoEm ?? '')
    setBaixaFormaPagamento(cobranca.formaPagamento ?? '')
    setBaixaFieldErrors({})
  }

  function closeBaixa() {
    if (baixaSubmitting) return
    setBaixaTarget(null)
    setBaixaRecebidoEm('')
    setBaixaFormaPagamento('')
    setBaixaFieldErrors({})
    restaurarFoco(baixaTriggerRef)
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
      setNotice('Pagamento registrado.')
      setBaixaTarget(null)
      setBaixaRecebidoEm('')
      setBaixaFormaPagamento('')
      restaurarFoco(baixaTriggerRef)
      refetch()
      refetchResumo()
    } catch (err) {
      const apiFieldErrors = getApiFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) setBaixaFieldErrors(apiFieldErrors)
      setActionError(getApiErrorMessage(err, 'Não foi possível registrar o pagamento. Tente novamente.'))
    } finally {
      setBaixaSubmitting(false)
    }
  }

  function openCancel(cobranca: CobrancaApi) {
    resetMessages()
    // Troca de modal: não devolve o foco ao gatilho da baixa.
    baixaTriggerRef.current = null
    setBaixaTarget(null)
    setShowExport(false)
    cancelTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setCancelTarget(cobranca)
  }

  function closeCancel() {
    if (cancelSubmitting) return
    setCancelTarget(null)
    restaurarFoco(cancelTriggerRef)
  }

  async function handleCancel() {
    if (!cancelTarget) return
    resetMessages()
    setCancelSubmitting(true)
    try {
      await cancelarCobranca(cancelTarget.id)
      setNotice('Cobrança cancelada com sucesso.')
      setCancelTarget(null)
      restaurarFoco(cancelTriggerRef)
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
    if (!exportMes) fieldErrors.mes = 'Escolha o mês.'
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
        description="Totais do mês escolhido."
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
                  <p className="mt-1 text-xs text-[var(--muted)]">Conta todos os meses, não só o escolhido.</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">Cobranças que vencem no mês</p>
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
                      <p className="text-sm text-[var(--muted)]">{item.quantidade} {item.quantidade === 1 ? 'cobrança' : 'cobranças'}</p>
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
        description="Consulte cobranças, registre pagamentos, cancele cobranças pendentes e baixe a planilha do mês."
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
                  setCancelTarget(null)
                  setExportMes(mesFiltro || currentMonth())
                }
                setExportFieldErrors({})
                return next
              })
            }}
          >
            Baixar planilha do mês
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Situação das cobranças">
            {TABS.map((t) => {
              const active = tab === t.value
              return (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--ink)]' : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-muted)]'}`}
                  onClick={() => switchTab(t.value)}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
          <p className="text-sm text-[var(--muted)]">{TABS.find((t) => t.value === tab)?.description}</p>

          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto] sm:items-end" onSubmit={applyFilters}>
            <Input
              label="Mês"
              type="month"
              value={mesFiltro}
              onChange={(e) => setMesFiltro(e.target.value)}
            />
            <Input
              label="Buscar por nome do aluno"
              value={nomeFiltro}
              onChange={(e) => setNomeFiltro(e.target.value)}
              placeholder="Ex.: Ana Silva"
            />
            <Button type="submit" variant="secondary">Filtrar</Button>
            <Button type="button" variant="ghost" onClick={clearFilters}>Limpar</Button>
          </form>
        </div>
      </Card>

      {showExport ? (
        <Card title="Baixar planilha de cobranças pagas" description="Confirme sua senha para baixar a planilha (arquivo CSV) do mês escolhido. O arquivo pode conter dados pessoais.">
          <form className="space-y-3 max-w-md" onSubmit={handleExport} noValidate>
            <Input
              label="Mês"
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
                {bloqueado ? 'Aguarde para tentar novamente' : 'Baixar planilha (CSV)'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => { setShowExport(false); setExportSenha(''); setExportFieldErrors({}); }} disabled={exportSubmitting}>Cancelar</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {notice ? <Notice variant="success" live="polite" title="Sucesso">{notice}</Notice> : null}
      {bloqueado && mensagem ? (
        <Notice variant="error" live="polite" title="Não foi possível concluir">{mensagem}</Notice>
      ) : null}
      {!bloqueado && actionError ? <Notice variant="error" live="polite" title="Não foi possível concluir">{actionError}</Notice> : null}

      <Card title="Cobranças" description={data ? data.totalElements === 1 ? '1 cobrança encontrada.' : `${data.totalElements} cobranças encontradas.` : 'Suas cobranças.'}>
        {isLoading && !data ? <p className="text-sm text-[var(--muted)]" role="status">Carregando cobranças...</p> : null}
        {error ? (
          <Notice variant="error" live="polite" title="Erro ao carregar cobranças">
            <p>{getApiErrorMessage(error, 'Não foi possível carregar as cobranças.')}</p>
            <div className="mt-3"><Button variant="secondary" onClick={refetch}>Tentar novamente</Button></div>
          </Notice>
        ) : null}
        {!error && data && data.content.length === 0 ? (
          <Notice variant="info" title="Nenhuma cobrança encontrada">Mude os filtros para ver outras cobranças.</Notice>
        ) : null}
        {!error && data && data.content.length > 0 ? (
          <>
            {isRefreshing ? <p className="text-sm text-[var(--muted)] mb-3" role="status">Atualizando cobranças...</p> : null}
            <Table caption="Cobranças financeiras">
              <TableHead>
                <TableRow>
                  <Th>Aluno</Th>
                  <Th>Modalidade</Th>
                  <Th>Valor</Th>
                  <Th>Vencimento</Th>
                  <Th>Período</Th>
                  <Th>Situação</Th>
                  <Th>Recebido em</Th>
                  <Th>Forma de pagamento</Th>
                  <Th>Ações</Th>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.content.map((cobranca) => {
                  const isPendente = cobranca.status === 'PENDENTE'
                  return (
                    <TableRow key={cobranca.id}>
                      <Td>
                        <Link className="font-bold text-[var(--link)] underline" to={`/app/alunos/${cobranca.alunoId}`}>
                          {cobranca.alunoNome || 'Ver aluno'}
                        </Link>
                      </Td>
                      <Td>{cobranca.modalidadeNome || '—'}</Td>
                      <Td>{formatCurrency(cobranca.valor)}</Td>
                      <Td>{formatDate(cobranca.vencimentoEm)}</Td>
                      <Td>{periodLabel(cobranca)}</Td>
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
                              <Button variant="secondary" onClick={() => openBaixa(cobranca)} disabled={baixaSubmitting || cancelSubmitting} aria-label={`Registrar pagamento da cobrança de ${cobranca.alunoNome || 'aluno'}`}>Registrar pagamento</Button>
                              <Button variant="danger" onClick={() => openCancel(cobranca)} disabled={baixaSubmitting || cancelSubmitting} aria-label={`Cancelar cobrança de ${cobranca.alunoNome || 'aluno'}`}>Cancelar</Button>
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

      {baixaTarget ? (
        <CobrancaBaixaModal
          cobranca={baixaTarget}
          recebidoEm={baixaRecebidoEm}
          formaPagamento={baixaFormaPagamento}
          fieldErrors={baixaFieldErrors}
          submitting={baixaSubmitting}
          onRecebidoEmChange={setBaixaRecebidoEm}
          onFormaPagamentoChange={setBaixaFormaPagamento}
          onSubmit={(e) => void handleBaixa(e)}
          onClose={closeBaixa}
        />
      ) : null}

      {cancelTarget ? (
        <CobrancaCancelModal
          cobranca={cancelTarget}
          submitting={cancelSubmitting}
          onConfirm={() => void handleCancel()}
          onClose={closeCancel}
        />
      ) : null}
    </div>
  )
}
