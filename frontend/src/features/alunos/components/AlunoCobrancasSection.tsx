import { useState, type FormEvent } from 'react'
import { Button, Card, Notice, Table, TableBody, TableHead, TableRow, Td, Th } from '../../../components/ui'
import { useAlunoCobrancas } from '../hooks/useAlunoCobrancas'
import { AlunoCobrancasPrevistasCard } from './AlunoCobrancasPrevistasCard'
import type { CobrancaApi, StatusCobranca } from '../types'
import { baixarCobranca, cancelarCobranca } from '../../financeiro/services/financeiroApi'
import { CobrancaBaixaModal } from '../../financeiro/components/CobrancaBaixaModal'
import { CobrancaCancelModal } from '../../financeiro/components/CobrancaCancelModal'
import { getApiErrorMessage, getApiFieldErrors } from '../../financeiro/utils/errors'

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

function formatDate(value: string | null | undefined): string {
  if (!value) return '-'
  const [y, m, d] = value.split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function AlunoCobrancasSection({ alunoId }: { alunoId: string }) {
  const [page, setPage] = useState(0)
  const { data, isLoading, error, refetch } = useAlunoCobrancas(alunoId, page)
  const [notice, setNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [baixaTarget, setBaixaTarget] = useState<CobrancaApi | null>(null)
  const [baixaRecebidoEm, setBaixaRecebidoEm] = useState('')
  const [baixaFormaPagamento, setBaixaFormaPagamento] = useState('')
  const [baixaFieldErrors, setBaixaFieldErrors] = useState<Record<string, string>>({})
  const [baixaSubmitting, setBaixaSubmitting] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<CobrancaApi | null>(null)
  const [cancelSubmitting, setCancelSubmitting] = useState(false)

  function resetMessages() {
    setNotice(null)
    setActionError(null)
  }

  function openBaixa(c: CobrancaApi) {
    resetMessages()
    setCancelTarget(null)
    setBaixaTarget(c)
    setBaixaRecebidoEm(c.recebidoEm ?? '')
    setBaixaFormaPagamento(c.formaPagamento ?? '')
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
      setNotice('Pagamento registrado.')
      setBaixaTarget(null)
      refetch()
    } catch (err) {
      const apiFieldErrors = getApiFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) setBaixaFieldErrors(apiFieldErrors)
      setActionError(getApiErrorMessage(err, 'Não foi possível registrar o pagamento. Tente novamente.'))
    } finally {
      setBaixaSubmitting(false)
    }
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
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Não foi possível cancelar a cobrança.'))
    } finally {
      setCancelSubmitting(false)
    }
  }

  if (isLoading) return <p className="text-sm text-[var(--muted)]">Carregando cobranças...</p>
  if (error) {
    return (
      <Notice variant="error" live="polite" title="Erro ao carregar cobranças">
        <p>Não foi possível carregar as cobranças do aluno.</p>
        <div className="mt-3"><Button variant="secondary" onClick={refetch}>Tentar novamente</Button></div>
      </Notice>
    )
  }
  if (!data || data.content.length === 0) {
    return (
      <div className="space-y-3">
        <Notice variant="info" title="Sem cobranças">Este aluno ainda não possui cobranças registradas.</Notice>
        <AlunoCobrancasPrevistasCard alunoId={alunoId} />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {notice ? <Notice variant="success" live="polite" title="Sucesso">{notice}</Notice> : null}
      {actionError ? <Notice variant="error" live="polite" title="Não foi possível concluir">{actionError}</Notice> : null}

      <Card title="Cobranças" description={data.totalElements === 1 ? '1 cobrança encontrada.' : `${data.totalElements} cobranças encontradas.`}>
        <Table caption="Cobranças do aluno">
          <TableHead>
            <TableRow>
              <Th>Vencimento</Th>
              <Th>Modalidade</Th>
              <Th>Valor</Th>
              <Th>Registro</Th>
              <Th>Situação</Th>
              <Th>Recebimento</Th>
              <Th>Ações</Th>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.content.map((c) => {
              const isPendente = c.status === 'PENDENTE'
              return (
                <TableRow key={c.id}>
                  <Td>{formatDate(c.vencimentoEm)}</Td>
                  <Td>{c.modalidadeNome || '—'}</Td>
                  <Td>{formatCurrency(c.valor)}</Td>
                  <Td>{statusLabel[c.status]}</Td>
                  <Td>{c.situacao ? (situacaoLabel[c.situacao] ?? c.situacao) : statusLabel[c.status]}</Td>
                  <Td>{formatDate(c.recebidoEm)}</Td>
                  <Td>
                    {isPendente ? (
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" onClick={() => openBaixa(c)} disabled={baixaSubmitting || cancelSubmitting}>Registrar pagamento</Button>
                        <Button variant="danger" onClick={() => { resetMessages(); setBaixaTarget(null); setCancelTarget(c) }} disabled={baixaSubmitting || cancelSubmitting}>Cancelar</Button>
                      </div>
                    ) : (
                      <span className="text-sm text-[var(--muted)]">—</span>
                    )}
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
      </Card>

      <AlunoCobrancasPrevistasCard alunoId={alunoId} />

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
          onClose={() => { if (!baixaSubmitting) setBaixaTarget(null) }}
        />
      ) : null}

      {cancelTarget ? (
        <CobrancaCancelModal
          cobranca={cancelTarget}
          submitting={cancelSubmitting}
          onConfirm={() => void handleCancel()}
          onClose={() => { if (!cancelSubmitting) setCancelTarget(null) }}
        />
      ) : null}
    </div>
  )
}
