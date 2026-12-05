import { useEffect, useRef } from 'react'
import { Button, Notice } from '../../../components/ui'
import type { CobrancaApi } from '../types'
import { formatCurrency, formatDate } from '../utils/format'

interface Props {
  cobranca: CobrancaApi
  submitting: boolean
  onConfirm: () => void
  onClose: () => void
}

export function CobrancaCancelModal({ cobranca, submitting, onConfirm, onClose }: Props) {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    cancelBtnRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (!submitting) onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, submitting])

  const periodo = cobranca.periodoInicio || cobranca.periodoFim
    ? `${formatDate(cobranca.periodoInicio)} a ${formatDate(cobranca.periodoFim)}`
    : '—'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Confirmar cancelamento de cobrança"
        className="w-full max-w-xl rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg"
      >
        <div className="mb-4 space-y-1">
          <h2 className="text-xl font-semibold text-[var(--ink)]">Cancelar cobrança</h2>
          <p className="text-sm text-[var(--muted)]">Revise o contexto antes de confirmar. Esta ação é definitiva para cobranças pendentes elegíveis.</p>
        </div>

        <dl className="mb-4 grid gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm sm:grid-cols-2">
          <div><dt className="font-semibold text-[var(--muted)]">Aluno</dt><dd className="text-[var(--ink)]">{cobranca.alunoNome || '—'}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Modalidade</dt><dd className="text-[var(--ink)]">{cobranca.modalidadeNome || '—'}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Valor</dt><dd className="text-[var(--ink)]">{formatCurrency(cobranca.valor)}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Vencimento</dt><dd className="text-[var(--ink)]">{formatDate(cobranca.vencimentoEm)}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Período</dt><dd className="text-[var(--ink)]">{periodo}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Situação</dt><dd className="text-[var(--ink)]">{cobranca.situacao ?? cobranca.status}</dd></div>
        </dl>

        <div className="space-y-3">
          <Notice variant="warning" title="Atenção">
            <p>O cancelamento é definitivo. Cobrança paga não pode ser cancelada.</p>
            <p className="mt-1">Se esta cobrança pertencer a um plano mensal ativo, o cancelamento não encerra o plano nem impede novas gerações conforme as regras do contrato. Para interromper cobranças futuras, avalie o encerramento da contratação.</p>
          </Notice>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button ref={cancelBtnRef} variant="danger" onClick={onConfirm} loading={submitting} disabled={submitting}>Confirmar cancelamento</Button>
            <Button variant="secondary" onClick={onClose} disabled={submitting}>Voltar</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
