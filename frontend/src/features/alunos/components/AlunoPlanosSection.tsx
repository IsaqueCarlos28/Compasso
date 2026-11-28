import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Card, Input, Notice } from '../../../components/ui'
import { closePlano, createPlano, patchPlano } from '../services/alunosApi'
import { usePlanosAluno } from '../hooks/usePlanosAluno'
import type { PeriodicidadePlano, PlanoApi, PlanoCreateApi, PlanoPatchApi } from '../types'
import { getApiErrorMessage } from '../utils/errors'

function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const [y, m, d] = value.split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

interface PlanoFormProps {
  initial?: PlanoApi
  alunoAtivo: boolean
  isSubmitting: boolean
  onCancel: () => void
  onSubmit: (payload: PlanoCreateApi | PlanoPatchApi) => Promise<void>
}

function PlanoForm({ initial, alunoAtivo, isSubmitting, onCancel, onSubmit }: PlanoFormProps) {
  const [periodicidade, setPeriodicidade] = useState<PeriodicidadePlano>(initial?.periodicidade ?? 'MENSAL')
  const [valor, setValor] = useState(initial ? String(initial.valor) : '')
  const [inicioEm, setInicioEm] = useState(initial?.inicioEm ?? '')
  const [diaVencimento, setDiaVencimento] = useState(initial?.diaVencimento?.toString() ?? '')
  const [prazoVencimentoDias, setPrazoVencimentoDias] = useState(initial?.prazoVencimentoDias?.toString() ?? '0')
  const [localError, setLocalError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setLocalError(null)
    if (!alunoAtivo && !initial) {
      setLocalError('Aluno inativo não pode receber novo plano.')
      return
    }
    const valorNum = Number(valor.replace(',', '.'))
    if (!valor || Number.isNaN(valorNum) || valorNum < 0) {
      setLocalError('Informe um valor válido.')
      return
    }
    if (!inicioEm) {
      setLocalError('Informe a data de início.')
      return
    }
    if (periodicidade === 'MENSAL') {
      const dia = Number(diaVencimento)
      if (!diaVencimento || !Number.isInteger(dia) || dia < 1 || dia > 28) {
        setLocalError('Informe o dia de vencimento entre 1 e 28.')
        return
      }
      await onSubmit({ periodicidade, valor: valorNum, inicioEm, diaVencimento: dia, prazoVencimentoDias: null })
      return
    }
    const prazo = Number(prazoVencimentoDias)
    if (prazoVencimentoDias === '' || !Number.isInteger(prazo) || prazo < 0) {
      setLocalError('Informe o prazo de vencimento em dias (0 ou maior).')
      return
    }
    await onSubmit({ periodicidade, valor: valorNum, inicioEm, diaVencimento: null, prazoVencimentoDias: prazo })
  }

  return (
    <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)} noValidate>
      {localError ? <Notice variant="error" live="polite">{localError}</Notice> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="plano-periodicidade">Periodicidade</label>
          <select id="plano-periodicidade" className="input" value={periodicidade} onChange={(e) => setPeriodicidade(e.target.value as PeriodicidadePlano)}>
            <option value="MENSAL">Mensal</option>
            <option value="POR_AULA">Por aula</option>
          </select>
        </div>
        <Input label="Valor" value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" required />
        <Input label="Início" type="date" value={inicioEm} onChange={(e) => setInicioEm(e.target.value)} required />
        {periodicidade === 'MENSAL' ? (
          <Input label="Dia de vencimento (1-28)" value={diaVencimento} onChange={(e) => setDiaVencimento(e.target.value)} inputMode="numeric" required />
        ) : (
          <Input label="Prazo de vencimento (dias)" value={prazoVencimentoDias} onChange={(e) => setPrazoVencimentoDias(e.target.value)} inputMode="numeric" required />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={isSubmitting}>{initial ? 'Salvar plano' : 'Criar plano'}</Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>Cancelar</Button>
      </div>
    </form>
  )
}

export function AlunoPlanosSection({ alunoId, alunoAtivo, refreshKey = 0 }: { alunoId: string; alunoAtivo: boolean; refreshKey?: number }) {
  const { planos, isLoading, error, refetch } = usePlanosAluno(alunoId, refreshKey)
  const [mode, setMode] = useState<'idle' | 'create' | 'edit'>('idle')
  const [editing, setEditing] = useState<PlanoApi | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmingCloseId, setConfirmingCloseId] = useState<string | null>(null)
  const closeDialogRef = useRef<HTMLDivElement | null>(null)
  const closeTriggerRef = useRef<HTMLButtonElement | null>(null)
  const mountedRef = useRef(true)
  const alunoIdRef = useRef(alunoId)

  useEffect(() => {
    alunoIdRef.current = alunoId
  }, [alunoId])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (confirmingCloseId) {
      closeDialogRef.current?.focus()
    }
  }, [confirmingCloseId])

  function isStale(actionAlunoId: string): boolean {
    return !mountedRef.current || alunoIdRef.current !== actionAlunoId
  }

  function restoreCloseFocus() {
    const trigger = closeTriggerRef.current
    if (trigger && trigger.isConnected) {
      trigger.focus()
      return
    }
    document.getElementById('aluno-planos-section')?.focus()
  }

  const activePlano = planos?.find((p) => p.status === 'ATIVO') ?? null

  async function handleCreate(payload: PlanoCreateApi | PlanoPatchApi) {
    const actionAlunoId = alunoId
    setIsSubmitting(true)
    setActionError(null)
    try {
      await createPlano(actionAlunoId, payload as PlanoCreateApi)
      if (isStale(actionAlunoId)) return
      setMode('idle')
      setNotice('Plano criado com sucesso.')
      refetch()
    } catch (err) {
      if (isStale(actionAlunoId)) return
      setActionError(getApiErrorMessage(err, 'Não foi possível criar o plano.'))
    } finally {
      if (!isStale(actionAlunoId)) setIsSubmitting(false)
    }
  }

  async function handleEdit(payload: PlanoCreateApi | PlanoPatchApi) {
    if (!editing) return
    const actionAlunoId = alunoId
    setIsSubmitting(true)
    setActionError(null)
    try {
      await patchPlano(editing.id, payload as PlanoPatchApi)
      if (isStale(actionAlunoId)) return
      setMode('idle')
      setEditing(null)
      setNotice('Plano atualizado com sucesso.')
      refetch()
    } catch (err) {
      if (isStale(actionAlunoId)) return
      setActionError(getApiErrorMessage(err, 'Não foi possível atualizar o plano.'))
    } finally {
      if (!isStale(actionAlunoId)) setIsSubmitting(false)
    }
  }

  async function handleClose(plano: PlanoApi): Promise<boolean> {
    const actionAlunoId = alunoId
    setIsSubmitting(true)
    setActionError(null)
    try {
      await closePlano(plano.id)
      if (isStale(actionAlunoId)) return false
      setConfirmingCloseId(null)
      setNotice('Plano encerrado com sucesso.')
      refetch()
      return true
    } catch (err) {
      if (isStale(actionAlunoId)) return false
      setActionError(getApiErrorMessage(err, 'Não foi possível encerrar o plano.'))
      return false
    } finally {
      if (!isStale(actionAlunoId)) setIsSubmitting(false)
    }
  }

  return (
    <div id="aluno-planos-section" tabIndex={-1} className="space-y-4 focus:outline-none">
      {notice ? <Notice variant="success" live="polite">{notice}</Notice> : null}
      {actionError ? <Notice variant="error" live="polite" title="Erro na operação">{actionError}</Notice> : null}

      {isLoading ? <p className="text-sm text-[var(--muted)]">Carregando planos...</p> : null}
      {error ? (
        <Notice variant="error" live="polite" title="Erro ao carregar planos">
          <p>Não foi possível carregar os planos.</p>
          <div className="mt-3"><Button variant="secondary" onClick={refetch}>Tentar novamente</Button></div>
        </Notice>
      ) : null}

      {!isLoading && !error && planos && planos.length === 0 && mode !== 'create' ? (
        <Notice variant="info" title="Sem plano">Este aluno não possui plano cadastrado.</Notice>
      ) : null}

      {!isLoading && !error && planos && planos.length > 0 ? (
        <Card title="Planos" description="Histórico e situação dos planos do aluno.">
          <div className="space-y-3">
            {planos.map((plano) => (
              <div key={plano.id} className="rounded-xl border border-[var(--border)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[var(--ink)]">
                      {plano.periodicidade === 'MENSAL' ? 'Mensal' : 'Por aula'} — {formatCurrency(plano.valor)}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      Início: {formatDate(plano.inicioEm)} | {plano.periodicidade === 'MENSAL' ? `Dia venc.: ${plano.diaVencimento ?? '—'}` : `Prazo: ${plano.prazoVencimentoDias ?? 0} dia(s)`}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      Status: {plano.status === 'ATIVO' ? 'Ativo' : `Encerrado em ${formatDate(plano.encerradoEm)}`}
                    </p>
                  </div>
                  {plano.status === 'ATIVO' && mode === 'idle' ? (
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={() => { setEditing(plano); setMode('edit'); setActionError(null); setNotice(null); setConfirmingCloseId(null) }}>Editar</Button>
                      <Button
                        variant="danger"
                        onClick={(e) => {
                          closeTriggerRef.current = e.currentTarget
                          setConfirmingCloseId(plano.id)
                          setActionError(null)
                          setNotice(null)
                        }}
                        disabled={isSubmitting}
                      >
                        Encerrar
                      </Button>
                    </div>
                  ) : null}
                </div>
                                {confirmingCloseId === plano.id && mode === 'idle' ? (
                  <div
                    ref={closeDialogRef}
                    tabIndex={-1}
                    className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-2,var(--surface))] p-4 focus:outline-none"
                    role="alertdialog"
                    aria-modal="false"
                    aria-labelledby={`confirm-close-title-${plano.id}`}
                    aria-describedby={`confirm-close-desc-${plano.id}`}
                  >
                    <p id={`confirm-close-title-${plano.id}`} className="font-semibold text-[var(--ink)]">Confirmar encerramento</p>
                    <p id={`confirm-close-desc-${plano.id}`} className="mt-1 text-sm text-[var(--muted)]">Encerrar este plano? O plano encerrado será mantido no histórico.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="danger"
                        onClick={() => {
                          void handleClose(plano).then((ok) => {
                            if (!mountedRef.current) return
                            if (ok) {
                              document.getElementById('aluno-planos-section')?.focus()
                            } else {
                              closeDialogRef.current?.focus()
                            }
                          })
                        }}
                        loading={isSubmitting}
                      >
                        Confirmar encerramento
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setConfirmingCloseId(null)
                          restoreCloseFocus()
                        }}
                        disabled={isSubmitting}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : null}
                {mode === 'edit' && editing?.id === plano.id ? (
                  <div className="mt-4">
                    <PlanoForm initial={plano} alunoAtivo={alunoAtivo} isSubmitting={isSubmitting} onCancel={() => { setMode('idle'); setEditing(null) }} onSubmit={handleEdit} />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {mode === 'create' ? (
        <Card title="Novo plano" description="Cadastre um novo plano para o aluno.">
          <PlanoForm alunoAtivo={alunoAtivo} isSubmitting={isSubmitting} onCancel={() => setMode('idle')} onSubmit={handleCreate} />
        </Card>
      ) : null}

      {!isLoading && !error && mode === 'idle' && !activePlano ? (
        <div>
          <Button onClick={() => { setMode('create'); setActionError(null); setNotice(null) }} disabled={!alunoAtivo}>
            Criar plano
          </Button>
          {!alunoAtivo ? <p className="mt-2 text-sm text-[var(--muted)]">Aluno inativo não pode receber novo plano.</p> : null}
        </div>
      ) : null}
    </div>
  )
}
