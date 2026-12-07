import { useEffect, type FormEvent } from 'react'
import { Button, Input } from '../../../components/ui'
import type { CobrancaApi } from '../types'
import { formatCurrency, formatDate } from '../utils/format'

interface Props {
  cobranca: CobrancaApi
  recebidoEm: string
  formaPagamento: string
  fieldErrors: Record<string, string>
  submitting: boolean
  onRecebidoEmChange: (v: string) => void
  onFormaPagamentoChange: (v: string) => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

export function CobrancaBaixaModal({
  cobranca,
  recebidoEm,
  formaPagamento,
  fieldErrors,
  submitting,
  onRecebidoEmChange,
  onFormaPagamentoChange,
  onSubmit,
  onClose,
}: Props) {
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Registrar baixa da cobrança"
        className="w-full max-w-xl rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg"
      >
        <div className="mb-4 space-y-1">
          <h2 className="text-xl font-semibold text-[var(--ink)]">Registrar baixa</h2>
          <p className="text-sm text-[var(--muted)]">Confirme os dados antes de registrar o recebimento integral.</p>
        </div>

        <dl className="mb-4 grid gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm sm:grid-cols-2">
          <div><dt className="font-semibold text-[var(--muted)]">Aluno</dt><dd className="text-[var(--ink)]">{cobranca.alunoNome || '—'}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Modalidade</dt><dd className="text-[var(--ink)]">{cobranca.modalidadeNome || '—'}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Valor</dt><dd className="text-[var(--ink)]">{formatCurrency(cobranca.valor)}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Vencimento</dt><dd className="text-[var(--ink)]">{formatDate(cobranca.vencimentoEm)}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Período</dt><dd className="text-[var(--ink)]">{cobranca.periodoInicio || cobranca.periodoFim ? `${formatDate(cobranca.periodoInicio)} a ${formatDate(cobranca.periodoFim)}` : '—'}</dd></div>
          <div><dt className="font-semibold text-[var(--muted)]">Cobrança</dt><dd className="text-[var(--ink)] break-all text-xs">{cobranca.id}</dd></div>
        </dl>

        <form className="space-y-3" onSubmit={onSubmit} noValidate>
          <Input
            autoFocus
            label="Data de recebimento"
            type="date"
            value={recebidoEm}
            onChange={(e) => onRecebidoEmChange(e.target.value)}
            error={fieldErrors.recebidoEm}
            required
          />
          <Input
            label="Forma de pagamento (opcional)"
            value={formaPagamento}
            onChange={(e) => onFormaPagamentoChange(e.target.value)}
            maxLength={30}
            error={fieldErrors.formaPagamento}
            helpText="Máximo 30 caracteres."
          />
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="submit" loading={submitting} disabled={submitting}>Confirmar baixa</Button>
            <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Cancelar</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
