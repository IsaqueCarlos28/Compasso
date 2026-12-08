import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Card, Input, Notice } from '../../../components/ui'
import { listModalidadesCatalogo } from '../services/alunosApi'
import { closePlano, createPlano, listCobrancasPrevistasPlano, patchPlano } from '../services/alunosApi'
import { usePlanosAluno } from '../hooks/usePlanosAluno'
import type { PlanoApi, PlanoCreateApi, PlanoPatchApi } from '../types'
import { normalizarFrequencia, type FrequenciaCobranca, type ModalidadeGestaoApi } from '../../../types/modalidade'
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
  const [modalidadeId, setModalidadeId] = useState(initial?.modalidadeId ?? '')
  const [frequencia, setFrequencia] = useState<FrequenciaCobranca>(initial?.frequenciaCobranca ?? 'MENSAL')
  const [valor, setValor] = useState(initial ? String(initial.valor) : '')
  const [duracaoMinutos, setDuracaoMinutos] = useState(
    initial?.duracaoMinutos != null ? String(initial.duracaoMinutos) : '',
  )
  const [inicioEm, setInicioEm] = useState(initial?.inicioEm ?? '')
  const [diaVencimento, setDiaVencimento] = useState(initial?.diaVencimento?.toString() ?? '')
  const [prazoVencimentoDias, setPrazoVencimentoDias] = useState(
    initial?.prazoVencimentoDias?.toString() ?? '0',
  )
  const [localError, setLocalError] = useState<string | null>(null)

  const [modalidades, setModalidades] = useState<ModalidadeGestaoApi[] | null>(null)
  const [modalidadesError, setModalidadesError] = useState(false)
  const [modalidadesReloadKey, setModalidadesReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    listModalidadesCatalogo()
      .then((data) => {
        if (active) setModalidades(data)
      })
      .catch(() => {
        if (active) setModalidadesError(true)
      })
    return () => {
      active = false
    }
  }, [modalidadesReloadKey])

  function selecionarModalidade(id: string) {
    setModalidadeId(id)
    const modalidade = modalidades?.find((m) => m.id === id)
    if (!modalidade) return
    if (modalidade.duracaoMinutos != null) setDuracaoMinutos(String(modalidade.duracaoMinutos))
    const frequenciaPadrao = normalizarFrequencia(modalidade.frequenciaCobrancaPadrao)
    if (frequenciaPadrao) setFrequencia(frequenciaPadrao)
    if (modalidade.valorReferencia != null) {
      setValor((atual) => (atual === '' ? String(modalidade.valorReferencia) : atual))
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setLocalError(null)
    if (!alunoAtivo && !initial) {
      setLocalError('Reative o aluno para criar uma nova contratação.')
      return
    }
    if (!initial && !modalidadeId) {
      setLocalError('Selecione uma modalidade.')
      return
    }
    const valorNormalizado = valor.trim().replace(',', '.')
    const valorNum = Number(valorNormalizado)
    if (!valorNormalizado || Number.isNaN(valorNum) || valorNum < 0) {
      setLocalError('Informe um valor válido.')
      return
    }
    // O backend aceita no máximo 8 dígitos inteiros e 2 casas decimais; fora disso responde 400.
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(valorNormalizado)) {
      setLocalError('Informe o valor com no máximo 8 dígitos e 2 casas decimais.')
      return
    }
    const duracao = Number(duracaoMinutos)
    if (
      !duracaoMinutos ||
      !Number.isInteger(duracao) ||
      duracao < 1 ||
      duracao > 32767
    ) {
      setLocalError('Informe a duração em minutos (de 1 a 32767).')
      return
    }
    if (!inicioEm) {
      setLocalError('Informe a data de início.')
      return
    }
    // O campo de data do navegador aceita anos com mais de 4 dígitos, que o backend não consegue ler (400).
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inicioEm)) {
      setLocalError('Informe uma data de início válida, com ano de 4 dígitos.')
      return
    }
    if (frequencia === 'MENSAL') {
      const dia = Number(diaVencimento)
      if (!diaVencimento || !Number.isInteger(dia) || dia < 1 || dia > 28) {
        setLocalError('Informe o dia de vencimento entre 1 e 28.')
        return
      }
    } else {
      const prazo = Number(prazoVencimentoDias)
      if (prazoVencimentoDias === '' || !Number.isInteger(prazo) || prazo < 0) {
        setLocalError('Informe em quantos dias a cobrança vence (0 ou mais).')
        return
      }
    }

    const comum = {
      frequenciaCobranca: frequencia,
      valor: valorNum,
      duracaoMinutos: duracao,
      inicioEm,
      diaVencimento: frequencia === 'MENSAL' ? Number(diaVencimento) : null,
      prazoVencimentoDias: frequencia === 'MENSAL' ? null : Number(prazoVencimentoDias),
    }

    if (initial) {
      await onSubmit(comum)
      return
    }
    await onSubmit({ modalidadeId, ...comum })
  }

  return (
    <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)} noValidate>
      {localError ? <Notice variant="error" live="polite">{localError}</Notice> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {initial ? (
          <p className="text-sm text-[var(--muted)] sm:col-span-2">
            Modalidade:{' '}
            <strong className="text-[var(--ink)]">
              {modalidades?.find((m) => m.id === initial.modalidadeId)?.nome ?? initial.modalidadeId}
            </strong>
          </p>
        ) : (
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="plano-modalidade">Modalidade</label>
            {modalidadesError ? (
              <div className="space-y-2">
                <p className="error-text" role="status">Não foi possível carregar as modalidades.</p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setModalidadesError(false)
                    setModalidadesReloadKey((v) => v + 1)
                  }}
                >
                  Tentar novamente
                </Button>
              </div>
            ) : (
              <select
                id="plano-modalidade"
                className="input"
                value={modalidadeId}
                onChange={(e) => selecionarModalidade(e.target.value)}
                required
              >
                <option value="">
                  {modalidades === null ? 'Carregando modalidades...' : 'Selecione uma modalidade'}
                </option>
                {(modalidades ?? []).filter((modalidade) => modalidade.ativa).map((modalidade) => (
                  <option key={modalidade.id} value={modalidade.id}>
                    {modalidade.nome}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
        <div>
          <label className="field-label" htmlFor="plano-frequencia">Frequência de cobrança</label>
          <select
            id="plano-frequencia"
            className="input"
            value={frequencia}
            onChange={(e) => setFrequencia(e.target.value as FrequenciaCobranca)}
          >
            <option value="MENSAL">Mensal</option>
            <option value="POR_AULA">Por aula</option>
          </select>
        </div>
        <Input label="Valor" value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" required />
        <Input
          label="Duração (minutos)"
          value={duracaoMinutos}
          onChange={(e) => setDuracaoMinutos(e.target.value)}
          inputMode="numeric"
          required
        />
        <Input label="Início" type="date" value={inicioEm} onChange={(e) => setInicioEm(e.target.value)} required />
        {frequencia === 'MENSAL' ? (
          <Input label="Dia de vencimento (1-28)" value={diaVencimento} onChange={(e) => setDiaVencimento(e.target.value)} inputMode="numeric" required />
        ) : (
          <Input label="Dias para vencer" value={prazoVencimentoDias} onChange={(e) => setPrazoVencimentoDias(e.target.value)} inputMode="numeric" required />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={isSubmitting}>{initial ? 'Salvar contratação' : 'Criar contratação'}</Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>Cancelar</Button>
      </div>
    </form>
  )
}

export function AlunoPlanosSection({
  alunoId,
  alunoAtivo,
  onVerCobrancas,
}: {
  alunoId: string
  alunoAtivo: boolean
  onVerCobrancas?: () => void
}) {
  const { planos, isLoading, error, refetch } = usePlanosAluno(alunoId)
  const [mode, setMode] = useState<'idle' | 'create' | 'edit'>('idle')
  const [editing, setEditing] = useState<PlanoApi | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [noticeComAcaoCobrancas, setNoticeComAcaoCobrancas] = useState(false)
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

  function showNotice(text: string, comAcaoCobrancas = false) {
    setNotice(text)
    setNoticeComAcaoCobrancas(comAcaoCobrancas)
  }

  const activePlano = planos?.find((p) => p.status === 'ATIVO') ?? null

  async function handleCreate(payload: PlanoCreateApi | PlanoPatchApi) {
    const actionAlunoId = alunoId
    setIsSubmitting(true)
    setActionError(null)
    try {
      const criado = await createPlano(actionAlunoId, payload as PlanoCreateApi)
      if (isStale(actionAlunoId)) return
      setMode('idle')
      let texto = 'Contratação criada.'
      let comAcaoCobrancas = false
      if (criado.frequenciaCobranca === 'POR_AULA') {
        texto = 'Contratação criada. A cobrança será criada quando você agendar cada aula.'
      } else {
        try {
          // As datas vêm do backend; aqui só se pergunta se há cobrança prevista para mostrar.
          const previstas = await listCobrancasPrevistasPlano(criado.id, 1)
          if (isStale(actionAlunoId)) return
          if (previstas.length > 0) {
            texto = 'Contratação criada. As próximas cobranças aparecem como previstas na aba Cobranças. Elas ainda não foram geradas.'
            comAcaoCobrancas = Boolean(onVerCobrancas)
          }
        } catch {
          // A previsão é só informativa: se falhar, a contratação criada continua valendo.
        }
      }
      showNotice(texto, comAcaoCobrancas)
      refetch()
    } catch (err) {
      if (isStale(actionAlunoId)) return
      setActionError(getApiErrorMessage(err, 'Não foi possível criar a contratação. Tente novamente.'))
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
      showNotice('Alterações salvas.')
      refetch()
    } catch (err) {
      if (isStale(actionAlunoId)) return
      setActionError(getApiErrorMessage(err, 'Não foi possível salvar a contratação. Tente novamente.'))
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
      showNotice('Contratação encerrada.')
      refetch()
      return true
    } catch (err) {
      if (isStale(actionAlunoId)) return false
      setActionError(getApiErrorMessage(err, 'Não foi possível encerrar a contratação. Tente novamente.'))
      return false
    } finally {
      if (!isStale(actionAlunoId)) setIsSubmitting(false)
    }
  }

  return (
    <div id="aluno-planos-section" tabIndex={-1} className="space-y-4 focus:outline-none">
      {notice ? (
        <Notice variant="success" live="polite">
          <p>{notice}</p>
          {noticeComAcaoCobrancas && onVerCobrancas ? (
            <div className="mt-3"><Button variant="secondary" onClick={onVerCobrancas}>Ver cobranças</Button></div>
          ) : null}
        </Notice>
      ) : null}
      {actionError ? <Notice variant="error" live="polite" title="Não foi possível concluir">{actionError}</Notice> : null}

      {isLoading ? <p className="text-sm text-[var(--muted)]">Carregando contratações...</p> : null}
      {error ? (
        <Notice variant="error" live="polite" title="Erro ao carregar contratações">
          <p>Não foi possível carregar as contratações.</p>
          <div className="mt-3"><Button variant="secondary" onClick={refetch}>Tentar novamente</Button></div>
        </Notice>
      ) : null}

      {!isLoading && !error && planos && planos.length === 0 && mode !== 'create' ? (
        <Notice variant="info" title="Sem contratação">Este aluno ainda não tem contratação.</Notice>
      ) : null}

      {!isLoading && !error && planos && planos.length > 0 ? (
        <Card title="Contratações" description="Contratações atuais e encerradas do aluno.">
          <div className="space-y-3">
            {planos.map((plano) => (
              <div key={plano.id} className="rounded-xl border border-[var(--border)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[var(--ink)]">
                      {plano.frequenciaCobranca === 'MENSAL' ? 'Mensal' : 'Por aula'} — {formatCurrency(plano.valor)}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      Início: {formatDate(plano.inicioEm)} | Duração: {plano.duracaoMinutos} min | {plano.frequenciaCobranca === 'MENSAL' ? `Dia do vencimento: ${plano.diaVencimento ?? '—'}` : `Dias para vencer: ${plano.prazoVencimentoDias ?? 0}`}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      Situação: {plano.status === 'ATIVO' ? 'Ativo' : `Encerrado em ${formatDate(plano.encerradoEm)}`}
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
                    <p id={`confirm-close-desc-${plano.id}`} className="mt-1 text-sm text-[var(--muted)]">Encerrar esta contratação? Ela continuará no histórico.</p>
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
        <Card title="Nova contratação" description="Cadastre uma nova contratação para o aluno.">
          <PlanoForm alunoAtivo={alunoAtivo} isSubmitting={isSubmitting} onCancel={() => setMode('idle')} onSubmit={handleCreate} />
        </Card>
      ) : null}

      {!isLoading && !error && mode === 'idle' && !activePlano ? (
        <div>
          <Button onClick={() => { setMode('create'); setActionError(null); setNotice(null) }} disabled={!alunoAtivo}>
            Criar contratação
          </Button>
          {!alunoAtivo ? <p className="mt-2 text-sm text-[var(--muted)]">Reative o aluno para criar uma nova contratação.</p> : null}
        </div>
      ) : null}
    </div>
  )
}
