import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Button, Card, Notice } from '../../../components/ui'
import { AlunoCobrancasSection } from '../components/AlunoCobrancasSection'
import { AlunoForm } from '../components/AlunoForm'
import { AlunoHistoricoSection } from '../components/AlunoHistoricoSection'
import { AlunoLifecycleSection } from '../components/AlunoLifecycleSection'
import { AlunoPlanosSection } from '../components/AlunoPlanosSection'
import { AlunoStatusBadge } from '../components/AlunoStatusBadge'
import { useAluno } from '../hooks/useAluno'
import { patchAluno } from '../services/alunosApi'
import type { AlunoPatchApi } from '../types'
import { isAlunoAnonimizado } from '../utils/aluno'
import { getAlunoFieldErrors, getApiErrorMessage } from '../utils/errors'

type TabId = 'dados' | 'historico' | 'cobrancas' | 'planos'

function formatDate(date: string | null | undefined): string {
  if (!date) return '—'
  const [year, month, day] = date.split('-')
  if (!year || !month || !day) return date
  return `${day}/${month}/${year}`
}

function getLoadError(error: unknown): { title: string; message: string } {
  const status = (error as { status?: number } | null)?.status
  if (status === 404) {
    return { title: 'Aluno não encontrado', message: 'O aluno informado não foi encontrado ou não pertence à sua conta.' }
  }
  if (status === 403) {
    return { title: 'Acesso não permitido', message: 'Você não tem permissão para acessar este aluno.' }
  }
  return { title: 'Erro ao carregar aluno', message: getApiErrorMessage(error, 'Não foi possível carregar a ficha do aluno.') }
}

function AlunoDetailContent({ alunoId }: { alunoId: string }) {
  const location = useLocation()
  const { aluno, isLoading, error, refetch, setAluno } = useAluno(alunoId)
  const [tab, setTab] = useState<TabId>('dados')
  const [isEditing, setIsEditing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [serverFieldErrors, setServerFieldErrors] = useState<ReturnType<typeof getAlunoFieldErrors>>({})
  const [notice, setNotice] = useState<string | null>(null)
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
    const state = location.state as { notice?: string } | null
    if (state?.notice) {
      setNotice(state.notice)
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  useEffect(() => {
    if (aluno && isAlunoAnonimizado(aluno) && isEditing) {
      setIsEditing(false)
      setServerError(null)
      setServerFieldErrors({})
    }
  }, [aluno, isEditing])

  async function handleSubmit(payload: AlunoPatchApi) {
    if (Object.keys(payload).length === 0) {
      setIsEditing(false)
      setServerError(null)
      setServerFieldErrors({})
      return
    }
    const actionAlunoId = alunoId
    setIsSubmitting(true)
    setServerError(null)
    setServerFieldErrors({})
    try {
      const updated = await patchAluno(actionAlunoId, payload)
      if (!mountedRef.current || alunoIdRef.current !== actionAlunoId) return
      setAluno(updated)
      setIsEditing(false)
      setNotice('Aluno atualizado com sucesso.')
    } catch (err) {
      if (!mountedRef.current || alunoIdRef.current !== actionAlunoId) return
      setServerError(getApiErrorMessage(err, 'Não foi possível salvar as alterações.'))
      setServerFieldErrors(getAlunoFieldErrors(err))
    } finally {
      if (mountedRef.current && alunoIdRef.current === actionAlunoId) setIsSubmitting(false)
    }
  }

  if (isLoading && !aluno) return <p className="text-sm text-[var(--muted)]">Carregando ficha do aluno...</p>

  if (error || !aluno) {
    const loadError = error ? getLoadError(error) : { title: 'Aluno não encontrado', message: 'O aluno informado não foi encontrado.' }
    return (
      <div className="space-y-4">
        <p><Link className="text-sm font-bold text-[var(--link)] underline" to="/app/alunos">Voltar para alunos</Link></p>
        <Notice variant="error" live="polite" title={loadError.title}>
          <p>{loadError.message}</p>
          {error ? <div className="mt-3"><Button variant="secondary" onClick={refetch}>Tentar novamente</Button></div> : null}
        </Notice>
      </div>
    )
  }

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'dados', label: 'Dados do aluno' },
    { id: 'historico', label: 'Histórico de aulas' },
    { id: 'cobrancas', label: 'Cobranças' },
    { id: 'planos', label: 'Contratações' },
  ]

  function handleTabChange(nextTab: TabId) {
    if (nextTab === tab) return
    setTab(nextTab)
    if (isEditing) {
      setIsEditing(false)
      setServerError(null)
      setServerFieldErrors({})
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const { key } = event
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return
    event.preventDefault()
    const last = tabs.length - 1
    let nextIndex = index
    if (key === 'ArrowRight') nextIndex = index === last ? 0 : index + 1
    if (key === 'ArrowLeft') nextIndex = index === 0 ? last : index - 1
    if (key === 'Home') nextIndex = 0
    if (key === 'End') nextIndex = last
    const next = tabs[nextIndex]
    if (!next) return
    handleTabChange(next.id)
    document.getElementById(`aluno-tab-${next.id}`)?.focus()
  }

  return (
    <div className="space-y-6">
      <p><Link className="text-sm font-bold text-[var(--link)] underline" to="/app/alunos">Voltar para alunos</Link></p>

            {notice ? <Notice variant="success" live="polite" title="Sucesso">{notice}</Notice> : null}
      {isLoading && aluno ? <p className="text-sm text-[var(--muted)]" role="status">Atualizando dados do aluno...</p> : null}
      {isAlunoAnonimizado(aluno) ? (
        <Notice variant="info" title="Somente para consulta">
          Este aluno foi anonimizado. Os dados pessoais foram removidos e não é possível editar o cadastro. O histórico continua disponível para consulta.
        </Notice>
      ) : null}

      <Card title={aluno.nome} description="Resumo e acesso rápido às informações do aluno." actions={<AlunoStatusBadge ativo={aluno.ativo} anonimizado={isAlunoAnonimizado(aluno)} />}>
        <dl className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div><dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">Nascimento</dt><dd className="mt-1 text-sm text-[var(--ink)]">{formatDate(aluno.dataNascimento)}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">Responsável</dt><dd className="mt-1 text-sm text-[var(--ink)]">{aluno.responsavelLegal ? aluno.responsavelLegal.nome : 'Não informado'}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">Situação do cadastro</dt><dd className="mt-1 text-sm text-[var(--ink)]">{isAlunoAnonimizado(aluno) ? 'Anonimizado (somente consulta)' : aluno.ativo ? 'Ativo' : 'Inativo'}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Seções da ficha do aluno">
          {tabs.map((t, index) => (
            <button
              key={t.id}
              id={`aluno-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls={`aluno-panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              className={`btn ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleTabChange(t.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      <div
        role="tabpanel"
        id={`aluno-panel-${tab}`}
        aria-labelledby={`aluno-tab-${tab}`}
        tabIndex={0}
        className="space-y-6 focus:outline-none"
      >
        {tab === 'dados' ? (
          <>
          <Card
            title="Dados do aluno"
            description="Informações do cadastro."
            actions={!isEditing && aluno.nome !== 'Aluno anonimizado' ? <Button variant="secondary" onClick={() => { setIsEditing(true); setNotice(null); setServerError(null); setServerFieldErrors({}) }}>Editar</Button> : undefined}
          >
            {isEditing ? (
              <AlunoForm
                key={aluno.id}
                mode="edit"
                initialValue={aluno}
                isSubmitting={isSubmitting}
                onCancel={() => { setIsEditing(false); setServerError(null); setServerFieldErrors({}) }}
                onSubmit={handleSubmit}
                serverError={serverError}
                serverFieldErrors={serverFieldErrors}
              />
            ) : (
              <dl className="grid gap-4 sm:grid-cols-2">
                <div><dt className="text-sm font-semibold text-[var(--muted)]">Situação</dt><dd className="mt-1"><AlunoStatusBadge ativo={aluno.ativo} anonimizado={isAlunoAnonimizado(aluno)} /></dd></div>
                <div><dt className="text-sm font-semibold text-[var(--muted)]">Telefone/WhatsApp</dt><dd className="mt-1 text-sm text-[var(--ink)]">{aluno.telefone ?? '—'}</dd></div>
                <div><dt className="text-sm font-semibold text-[var(--muted)]">Data de nascimento</dt><dd className="mt-1 text-sm text-[var(--ink)]">{formatDate(aluno.dataNascimento)}</dd></div>
                <div><dt className="text-sm font-semibold text-[var(--muted)]">E-mail</dt><dd className="mt-1 text-sm text-[var(--ink)]">{aluno.email ?? '—'}</dd></div>
                <div className="sm:col-span-2"><dt className="text-sm font-semibold text-[var(--muted)]">Observações</dt><dd className="mt-1 text-sm text-[var(--ink)] whitespace-pre-wrap">{aluno.observacoes ?? '—'}</dd></div>
                <div><dt className="text-sm font-semibold text-[var(--muted)]">Responsável legal</dt><dd className="mt-1 text-sm text-[var(--ink)]">{aluno.responsavelLegal ? `${aluno.responsavelLegal.nome} (${aluno.responsavelLegal.contato})` : '—'}</dd></div>
              </dl>
            )}
          </Card>
          <AlunoLifecycleSection aluno={aluno} onRefresh={refetch} />
          </>
        ) : null}

        {tab === 'historico' ? <AlunoHistoricoSection alunoId={alunoId} /> : null}
        {tab === 'cobrancas' ? <AlunoCobrancasSection alunoId={alunoId} /> : null}
        {tab === 'planos' ? <AlunoPlanosSection alunoId={alunoId} alunoAtivo={aluno.ativo && !isAlunoAnonimizado(aluno)} onVerCobrancas={() => handleTabChange('cobrancas')} /> : null}
      </div>
    </div>
  )
}

export function AlunoDetailPage() {
  const { alunoId } = useParams<{ alunoId: string }>()
  if (!alunoId) {
    return (
      <div className="space-y-4">
        <p><Link className="text-sm font-bold text-[var(--link)] underline" to="/app/alunos">Voltar para alunos</Link></p>
        <Notice variant="error" live="polite" title="Aluno não encontrado">
          <p>O aluno informado não foi encontrado.</p>
        </Notice>
      </div>
    )
  }

  return <AlunoDetailContent key={alunoId} alunoId={alunoId} />
}
