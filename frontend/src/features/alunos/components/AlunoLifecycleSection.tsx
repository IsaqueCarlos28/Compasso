import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Card, Input, Notice } from '../../../components/ui'
import { triggerDownload } from '../../../utils/download'
import {
  anonimizarAluno,
  exportarAlunoCsv,
  inativarAluno,
  previewAnonimizacaoAluno,
  previewInativacaoAluno,
  reativarAluno,
} from '../services/alunosApi'
import type { AlunoApi, AnonimizacaoPreviaApi, InativacaoPreviaApi } from '../types'
import { isAlunoAnonimizado } from '../utils/aluno'
import { getApiErrorMessage } from '../utils/errors'
import { getRateLimitMessage } from '../../../services/api/errors'

interface Props {
  aluno: AlunoApi
  onRefresh: () => void
}

export function AlunoLifecycleSection({ aluno, onRefresh }: Props) {
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [sensivelBloqueado, setSensivelBloqueado] = useState(false)
  const sensivelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [inativacaoPrevia, setInativacaoPrevia] = useState<InativacaoPreviaApi | null>(null)
  const [showInativacao, setShowInativacao] = useState(false)

  const [anonimizacaoPrevia, setAnonimizacaoPrevia] = useState<AnonimizacaoPreviaApi | null>(null)
  const [showAnonimizacao, setShowAnonimizacao] = useState(false)
  const [anonSenha, setAnonSenha] = useState('')
  const [anonConfirmar, setAnonConfirmar] = useState(false)

  const [showExport, setShowExport] = useState(false)
  const [exportSenha, setExportSenha] = useState('')

  const inativacaoRef = useRef<HTMLDivElement | null>(null)
  const exportRef = useRef<HTMLFormElement | null>(null)
  const anonimizacaoRef = useRef<HTMLFormElement | null>(null)
  const mountedRef = useRef(true)
  const alunoIdRef = useRef(aluno.id)

  useEffect(() => {
    alunoIdRef.current = aluno.id
  }, [aluno.id])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (sensivelTimerRef.current) {
        clearTimeout(sensivelTimerRef.current)
        sensivelTimerRef.current = null
      }
    }
  }, [])

  const anon = isAlunoAnonimizado(aluno)

  useEffect(() => {
    if (showInativacao && inativacaoPrevia) inativacaoRef.current?.focus()
  }, [showInativacao, inativacaoPrevia])

  useEffect(() => {
    if (showExport) exportRef.current?.focus()
  }, [showExport])

  useEffect(() => {
    if (showAnonimizacao && anonimizacaoPrevia) anonimizacaoRef.current?.focus()
  }, [showAnonimizacao, anonimizacaoPrevia])

  function resetMessages() {
    setNotice(null)
    setActionError(null)
  }

  function isStale(actionAlunoId: string): boolean {
    return !mountedRef.current || alunoIdRef.current !== actionAlunoId
  }

  async function handlePreviewInativacao() {
    if (sensivelBloqueado) return
    const actionAlunoId = aluno.id
    resetMessages()
    setShowExport(false)
    setExportSenha('')
    setShowAnonimizacao(false)
    setAnonimizacaoPrevia(null)
    setAnonSenha('')
    setAnonConfirmar(false)
    setBusyAction('preview-inativacao')
    try {
      const previa = await previewInativacaoAluno(actionAlunoId)
      if (isStale(actionAlunoId)) return
      setInativacaoPrevia(previa)
      setShowInativacao(true)
    } catch (err) {
      if (isStale(actionAlunoId)) return
      setActionError(getApiErrorMessage(err, 'Não foi possível carregar a prévia de inativação.'))
    } finally {
      if (!isStale(actionAlunoId)) setBusyAction(null)
    }
  }

  async function handleInativar() {
    if (sensivelBloqueado) return
    const actionAlunoId = aluno.id
    resetMessages()
    setBusyAction('inativar')
    try {
      const resultado = await inativarAluno(actionAlunoId)
      if (isStale(actionAlunoId)) return
      setShowInativacao(false)
      setInativacaoPrevia(null)
      setNotice(`Aluno inativado. Aulas futuras canceladas: ${resultado.aulasCanceladas}. Cobranças pendentes canceladas: ${resultado.cobrancasCanceladas}.`)
      onRefresh()
    } catch (err) {
      if (isStale(actionAlunoId)) return
      const apiError = err as { status?: number; retryAfterSeconds?: number | null }
      if (apiError?.status === 429) {
        setActionError(getRateLimitMessage(err, 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.'))
        const seconds = apiError?.retryAfterSeconds
        if (typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0) {
          setSensivelBloqueado(true)
          if (sensivelTimerRef.current) clearTimeout(sensivelTimerRef.current)
          sensivelTimerRef.current = setTimeout(() => {
            setSensivelBloqueado(false)
            sensivelTimerRef.current = null
          }, seconds * 1000)
        }
      } else {
        setActionError(getApiErrorMessage(err, 'Não foi possível inativar o aluno.'))
      }
    } finally {
      if (!isStale(actionAlunoId)) setBusyAction(null)
    }
  }

  async function handleReativar() {
    const actionAlunoId = aluno.id
    resetMessages()
    setBusyAction('reativar')
    try {
      await reativarAluno(actionAlunoId)
      if (isStale(actionAlunoId)) return
      setNotice('Aluno reativado com sucesso. Aulas canceladas e plano encerrado não são recriados automaticamente.')
      onRefresh()
    } catch (err) {
      if (isStale(actionAlunoId)) return
      setActionError(getApiErrorMessage(err, 'Não foi possível reativar o aluno.'))
    } finally {
      if (!isStale(actionAlunoId)) setBusyAction(null)
    }
  }

  async function handleExport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sensivelBloqueado) return
    const actionAlunoId = aluno.id
    resetMessages()
    if (!exportSenha) {
      setActionError('Informe sua senha para confirmar a exportação.')
      return
    }
    setBusyAction('exportar')
    try {
      const { blob, filename } = await exportarAlunoCsv(actionAlunoId, exportSenha)
      if (isStale(actionAlunoId)) return
      triggerDownload(blob, filename ?? `aluno-${actionAlunoId}.csv`)
      setNotice('Exportação concluída. Verifique o arquivo baixado.')
      setExportSenha('')
      setShowExport(false)
    } catch (err) {
      if (isStale(actionAlunoId)) return
      const apiError = err as { status?: number; retryAfterSeconds?: number | null }
      if (apiError?.status === 429) {
        setActionError(getRateLimitMessage(err, 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.'))
        const seconds = apiError?.retryAfterSeconds
        if (typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0) {
          setSensivelBloqueado(true)
          if (sensivelTimerRef.current) clearTimeout(sensivelTimerRef.current)
          sensivelTimerRef.current = setTimeout(() => {
            setSensivelBloqueado(false)
            sensivelTimerRef.current = null
          }, seconds * 1000)
        }
      } else {
        setActionError(getApiErrorMessage(err, 'Não foi possível exportar os dados do aluno.'))
      }
    } finally {
      if (!isStale(actionAlunoId)) setBusyAction(null)
    }
  }

  async function handlePreviewAnonimizacao() {
    if (sensivelBloqueado) return
    const actionAlunoId = aluno.id
    resetMessages()
    setShowInativacao(false)
    setInativacaoPrevia(null)
    setShowExport(false)
    setExportSenha('')
    setBusyAction('preview-anonimizacao')
    try {
      const previa = await previewAnonimizacaoAluno(actionAlunoId)
      if (isStale(actionAlunoId)) return
      setAnonimizacaoPrevia(previa)
      setShowAnonimizacao(true)
      setAnonSenha('')
      setAnonConfirmar(false)
    } catch (err) {
      if (isStale(actionAlunoId)) return
      setActionError(getApiErrorMessage(err, 'Não foi possível carregar a prévia de anonimização.'))
    } finally {
      if (!isStale(actionAlunoId)) setBusyAction(null)
    }
  }

  async function handleAnonimizar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sensivelBloqueado) return
    const actionAlunoId = aluno.id
    resetMessages()
    if (!anonSenha) {
      setActionError('Informe sua senha para confirmar a anonimização.')
      return
    }
    if (!anonConfirmar) {
      setActionError('Confirme que você entende que a anonimização é irreversível.')
      return
    }
    setBusyAction('anonimizar')
    try {
      await anonimizarAluno(actionAlunoId, anonSenha)
      if (isStale(actionAlunoId)) return
      setShowAnonimizacao(false)
      setAnonimizacaoPrevia(null)
      setAnonSenha('')
      setAnonConfirmar(false)
      setNotice('Aluno anonimizado com sucesso. Os dados pessoais foram removidos conforme o contrato.')
      onRefresh()
    } catch (err) {
      if (isStale(actionAlunoId)) return
      const apiError = err as { status?: number; retryAfterSeconds?: number | null }
      if (apiError?.status === 429) {
        setActionError(getRateLimitMessage(err, 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.'))
        const seconds = apiError?.retryAfterSeconds
        if (typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0) {
          setSensivelBloqueado(true)
          if (sensivelTimerRef.current) clearTimeout(sensivelTimerRef.current)
          sensivelTimerRef.current = setTimeout(() => {
            setSensivelBloqueado(false)
            sensivelTimerRef.current = null
          }, seconds * 1000)
        }
      } else {
        setActionError(getApiErrorMessage(err, 'Não foi possível anonimizar o aluno.'))
      }
    } finally {
      if (!isStale(actionAlunoId)) setBusyAction(null)
    }
  }

  return (
    <Card title="Ciclo de vida e privacidade" description="Ações sensíveis do aluno. Operações só são concluídas após resposta válida da API.">
      <div className="space-y-4">
        {notice ? <Notice variant="success" live="polite">{notice}</Notice> : null}
        {actionError ? <Notice variant="error" live="polite" title="Erro na operação">{actionError}</Notice> : null}

        {anon && !notice ? (
          <Notice variant="info" title="Aluno anonimizado">
            Este aluno está anonimizado. Edição, reativação e nova anonimização ficam bloqueadas.
          </Notice>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {aluno.ativo && !anon ? (
            <Button variant="secondary" onClick={() => void handlePreviewInativacao()} loading={busyAction === 'preview-inativacao'} disabled={busyAction !== null || sensivelBloqueado}>
              Inativar aluno
            </Button>
          ) : null}
          {!aluno.ativo && !anon ? (
            <Button variant="secondary" onClick={() => void handleReativar()} loading={busyAction === 'reativar'} disabled={busyAction !== null || sensivelBloqueado}>
              Reativar aluno
            </Button>
          ) : null}
          <Button
            variant="secondary"
            onClick={() => {
              resetMessages()
              setShowExport((v) => {
                const next = !v
                if (next) {
                  setShowInativacao(false)
                  setInativacaoPrevia(null)
                  setShowAnonimizacao(false)
                  setAnonimizacaoPrevia(null)
                  setAnonSenha('')
                  setAnonConfirmar(false)
                }
                return next
              })
            }}
            disabled={busyAction !== null || sensivelBloqueado}
          >
            Exportar dados
          </Button>
          {!anon ? (
            <Button variant="danger" onClick={() => void handlePreviewAnonimizacao()} loading={busyAction === 'preview-anonimizacao'} disabled={busyAction !== null || sensivelBloqueado}>
              Anonimizar aluno
            </Button>
          ) : null}
        </div>

        {showInativacao && inativacaoPrevia ? (
          <div ref={inativacaoRef} tabIndex={-1} className="rounded-lg border border-[var(--border)] p-4 space-y-3 focus:outline-none" role="region" aria-label="Prévia de inativação">
            <p className="font-semibold text-[var(--ink)]">Prévia de inativação</p>
            <ul className="text-sm text-[var(--muted)] list-disc pl-5 space-y-1">
              <li>Aulas futuras a cancelar: <strong>{inativacaoPrevia.aulasFuturas}</strong></li>
              <li>Cobranças pendentes canceláveis: <strong>{inativacaoPrevia.cobrancasPendentesCancelaveis}</strong></li>
              <li>Cobranças pagas relacionadas (não serão alteradas): <strong>{inativacaoPrevia.cobrancasPagasRelacionadas}</strong></li>
            </ul>
            <p className="text-sm text-[var(--muted)]">A inativação encerrará o plano, cancelará aulas futuras e cobranças pendentes ligadas a essas aulas. Cobranças pagas relacionadas não serão alteradas.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" onClick={() => void handleInativar()} loading={busyAction === 'inativar'} disabled={busyAction !== null || sensivelBloqueado}>Confirmar inativação</Button>
              <Button variant="secondary" onClick={() => { setShowInativacao(false); setInativacaoPrevia(null); }} disabled={busyAction !== null || sensivelBloqueado}>Cancelar</Button>
            </div>
          </div>
        ) : null}

        {showExport ? (
          <form ref={exportRef} tabIndex={-1} className="rounded-lg border border-[var(--border)] p-4 space-y-3 focus:outline-none" onSubmit={handleExport} noValidate>
            <p className="font-semibold text-[var(--ink)]">Exportar dados do aluno</p>
            <p className="text-sm text-[var(--muted)]">Confirme sua senha para baixar o CSV. O arquivo pode conter dados pessoais; armazene-o com cuidado.</p>
            <Input label="Senha atual" type="password" name="senha-exportacao-aluno" autoComplete="current-password" value={exportSenha} onChange={(e) => setExportSenha(e.target.value)} required />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={busyAction === 'exportar'} disabled={busyAction !== null || sensivelBloqueado}>Exportar CSV</Button>
              <Button type="button" variant="secondary" onClick={() => { setShowExport(false); setExportSenha(''); }} disabled={busyAction !== null || sensivelBloqueado}>Cancelar</Button>
            </div>
          </form>
        ) : null}

        {showAnonimizacao && anonimizacaoPrevia ? (
          <form ref={anonimizacaoRef} tabIndex={-1} className="rounded-lg border border-[var(--danger,var(--border))] p-4 space-y-3 focus:outline-none" onSubmit={handleAnonimizar} noValidate aria-label="Confirmação de anonimização">
            <p className="font-semibold text-[var(--ink)]">Prévia de anonimização</p>
            <Notice variant="warning" title="Ação irreversível">
              A anonimização remove dados pessoais e não pode ser desfeita. Registros financeiros e de aulas necessários serão preservados sem identificação, conforme retenção.
            </Notice>
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">Dados pessoais que serão limpos/substituídos:</p>
              <ul className="text-sm text-[var(--muted)] list-disc pl-5">
                {anonimizacaoPrevia.dadosPessoais.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">Registros preservados:</p>
              <ul className="text-sm text-[var(--muted)] list-disc pl-5">
                {anonimizacaoPrevia.registrosPreservados.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <p className="text-sm text-[var(--muted)]">Aulas com observações limpas: <strong>{anonimizacaoPrevia.totalAulas}</strong>. Cobranças com descrições limpas: <strong>{anonimizacaoPrevia.totalCobrancas}</strong>.</p>
            <Input label="Senha atual" type="password" name="senha-anonimizacao-aluno" autoComplete="current-password" value={anonSenha} onChange={(e) => setAnonSenha(e.target.value)} required />
            <label className="flex items-start gap-2 text-sm text-[var(--ink)]">
              <input type="checkbox" checked={anonConfirmar} onChange={(e) => setAnonConfirmar(e.target.checked)} />
              <span>Entendo que esta anonimização é irreversível e que os dados pessoais identificáveis serão removidos.</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="danger" loading={busyAction === 'anonimizar'} disabled={busyAction !== null || sensivelBloqueado}>Confirmar anonimização</Button>
              <Button type="button" variant="secondary" onClick={() => { setShowAnonimizacao(false); setAnonimizacaoPrevia(null); setAnonSenha(''); setAnonConfirmar(false); }} disabled={busyAction !== null || sensivelBloqueado}>Cancelar</Button>
            </div>
          </form>
        ) : null}
      </div>
    </Card>
  )
}
