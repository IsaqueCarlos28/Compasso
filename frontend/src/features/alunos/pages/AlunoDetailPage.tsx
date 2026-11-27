import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Button, Card, Notice } from '../../../components/ui'
import { AlunoCobrancasSection } from '../components/AlunoCobrancasSection'
import { AlunoForm } from '../components/AlunoForm'
import { AlunoHistoricoSection } from '../components/AlunoHistoricoSection'
import { AlunoPlanosSection } from '../components/AlunoPlanosSection'
import { AlunoStatusBadge } from '../components/AlunoStatusBadge'
import { useAluno } from '../hooks/useAluno'
import { patchAluno } from '../services/alunosApi'
import type { AlunoPatchApi } from '../types'
import { getAlunoFieldErrors, getApiErrorMessage } from '../utils/errors'

type TabId = 'dados' | 'historico' | 'cobrancas' | 'planos'

function formatDate(date: string | null): string {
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

export function AlunoDetailPage() {
  const { alunoId } = useParams<{ alunoId: string }>()
  const location = useLocation()
  const { aluno, isLoading, error, refetch, setAluno } = useAluno(alunoId)
  const [tab, setTab] = useState<TabId>('dados')
  const [isEditing, setIsEditing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [serverFieldErrors, setServerFieldErrors] = useState<ReturnType<typeof getAlunoFieldErrors>>({})
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const state = location.state as { notice?: string } | null
    if (state?.notice) {
      setNotice(state.notice)
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  async function handleSubmit(payload: AlunoPatchApi) {
    if (!alunoId) return
    if (Object.keys(payload).length === 0) {
      setIsEditing(false)
      setServerError(null)
      setServerFieldErrors({})
      return
    }
    setIsSubmitting(true)
    setServerError(null)
    setServerFieldErrors({})
    try {
      const updated = await patchAluno(alunoId, payload)
      setAluno(updated)
      setIsEditing(false)
      setNotice('Aluno atualizado com sucesso.')
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Não foi possível salvar as alterações.'))
      setServerFieldErrors(getAlunoFieldErrors(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) return <p className="text-sm text-[var(--muted)]">Carregando ficha do aluno...</p>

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
    { id: 'dados', label: 'Dados cadastrais' },
    { id: 'historico', label: 'Histórico de aulas' },
    { id: 'cobrancas', label: 'Cobranças' },
    { id: 'planos', label: 'Planos' },
  ]

  return (
    <div className="space-y-6">
      <p><Link className="text-sm font-bold text-[var(--link)] underline" to="/app/alunos">Voltar para alunos</Link></p>

      {notice ? <Notice variant="success" live="polite" title="Sucesso">{notice}</Notice> : null}

      <Card title={aluno.nome} description="Ficha do aluno." actions={<AlunoStatusBadge ativo={aluno.ativo} />}>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Seções da ficha do aluno">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`btn ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      {tab === 'dados' ? (
        <Card
          title="Dados cadastrais"
          description="Informações cadastrais do aluno."
          actions={!isEditing ? <Button variant="secondary" onClick={() => { setIsEditing(true); setNotice(null); setServerError(null); setServerFieldErrors({}) }}>Editar</Button> : undefined}
        >
          {isEditing ? (
            <AlunoForm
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
              <div><dt className="text-sm font-semibold text-[var(--muted)]">Situação</dt><dd className="mt-1"><AlunoStatusBadge ativo={aluno.ativo} /></dd></div>
              <div><dt className="text-sm font-semibold text-[var(--muted)]">Telefone/WhatsApp</dt><dd className="mt-1 text-sm text-[var(--ink)]">{aluno.telefone ?? '—'}</dd></div>
              <div><dt className="text-sm font-semibold text-[var(--muted)]">Data de nascimento</dt><dd className="mt-1 text-sm text-[var(--ink)]">{formatDate(aluno.dataNascimento)}</dd></div>
              <div><dt className="text-sm font-semibold text-[var(--muted)]">E-mail</dt><dd className="mt-1 text-sm text-[var(--ink)]">{aluno.email ?? '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-sm font-semibold text-[var(--muted)]">Observações</dt><dd className="mt-1 text-sm text-[var(--ink)] whitespace-pre-wrap">{aluno.observacoes ?? '—'}</dd></div>
              <div><dt className="text-sm font-semibold text-[var(--muted)]">Responsável legal</dt><dd className="mt-1 text-sm text-[var(--ink)]">{aluno.responsavelLegal ? `${aluno.responsavelLegal.nome} (${aluno.responsavelLegal.contato})` : '—'}</dd></div>
            </dl>
          )}
        </Card>
      ) : null}

      {tab === 'historico' && alunoId ? <AlunoHistoricoSection alunoId={alunoId} /> : null}
      {tab === 'cobrancas' && alunoId ? <AlunoCobrancasSection alunoId={alunoId} /> : null}
      {tab === 'planos' && alunoId ? <AlunoPlanosSection alunoId={alunoId} alunoAtivo={aluno.ativo} /> : null}
    </div>
  )
}
