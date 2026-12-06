import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Notice } from '../../components/ui'
import { usePublicIndicators } from '../../features/agenda/hooks/usePublicIndicators'
import { listAlunos } from '../../features/alunos/services/alunosApi'
import { getCobrancaResumoMensal } from '../../features/financeiro/services/financeiroApi'
import type { CobrancaResumoMensal } from '../../features/financeiro/types'
import { getPublicProfile } from '../../services/api/public-page'
import type { PublicProfile } from '../../types/public-page'
import { apiRequest } from '../../services/api'
import type { PageResponse } from '../../types/api'

function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

type StepStatus = 'loading' | 'done' | 'todo' | 'error'

export function AppHomePage() {
  const currentMonth = useMemo(() => getCurrentMonth(), [])
  const [financeiro, setFinanceiro] = useState<CobrancaResumoMensal | null>(null)
  const [financeiroLoading, setFinanceiroLoading] = useState(true)
  const [financeiroError, setFinanceiroError] = useState<unknown>(null)

  const [alunosTotal, setAlunosTotal] = useState<number | null>(null)
  const [alunosLoading, setAlunosLoading] = useState(true)
  const [alunosError, setAlunosError] = useState<unknown>(null)

  const [modalidadesCount, setModalidadesCount] = useState<number | null>(null)
  const [modalidadesStatus, setModalidadesStatus] = useState<StepStatus>('loading')
  const [aulasCount, setAulasCount] = useState<number | null>(null)
  const [aulasStatus, setAulasStatus] = useState<StepStatus>('loading')

  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null)
  const [publicLoading, setPublicLoading] = useState(true)
  const [publicError, setPublicError] = useState<unknown>(null)

  const indicators = usePublicIndicators()

  useEffect(() => {
    let active = true
    void getCobrancaResumoMensal(currentMonth)
      .then((data) => { if (active) setFinanceiro(data) })
      .catch((err) => { if (active) setFinanceiroError(err) })
      .finally(() => { if (active) setFinanceiroLoading(false) })
    return () => { active = false }
  }, [currentMonth])

  useEffect(() => {
    let active = true
    void listAlunos({ page: 0, size: 1 })
      .then((data) => { if (active) setAlunosTotal(data.totalElements) })
      .catch((err) => { if (active) setAlunosError(err) })
      .finally(() => { if (active) setAlunosLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    void apiRequest<Array<{ id: string }>>('/professor/modalidades')
      .then((data) => {
        if (!active) return
        setModalidadesCount(data.length)
        setModalidadesStatus(data.length > 0 ? 'done' : 'todo')
      })
      .catch(() => { if (active) setModalidadesStatus('error') })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    const inicio = '2000-01-01T00:00:00Z'
    const fim = '2100-01-01T00:00:00Z'
    void apiRequest<PageResponse<{ id: string }>>(`/aulas?inicio=${encodeURIComponent(inicio)}&fim=${encodeURIComponent(fim)}&page=0&size=1&sort=inicioEm,asc`)
      .then((data) => {
        if (!active) return
        const total = data.totalElements ?? data.content.length
        setAulasCount(total)
        setAulasStatus(total > 0 ? 'done' : 'todo')
      })
      .catch(() => { if (active) setAulasStatus('error') })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    void getPublicProfile()
      .then((data) => { if (active) setPublicProfile(data) })
      .catch((err) => { if (active) setPublicError(err) })
      .finally(() => { if (active) setPublicLoading(false) })
    return () => { active = false }
  }, [])

  const alunoStep: StepStatus = alunosLoading ? 'loading' : alunosError ? 'error' : (alunosTotal ?? 0) > 0 ? 'done' : 'todo'

  const steps = [
    {
      id: 'modalidade',
      label: 'Criar modalidade',
      status: modalidadesStatus,
      description: modalidadesStatus === 'done'
        ? `${modalidadesCount ?? 0} modalidade(s) cadastrada(s).`
        : modalidadesStatus === 'error'
          ? 'N?o foi poss?vel verificar as modalidades.'
          : 'Cadastre a primeira modalidade do seu cat?logo interno.',
      to: '/app/aulas/modalidades',
      cta: modalidadesStatus === 'done' ? 'Ver modalidades' : 'Criar modalidade',
    },
    {
      id: 'aluno',
      label: 'Cadastrar aluno',
      status: alunoStep,
      description: alunoStep === 'done'
        ? `${alunosTotal ?? 0} aluno(s) cadastrado(s).`
        : alunoStep === 'error'
          ? 'N?o foi poss?vel verificar os alunos.'
          : 'Cadastre seu primeiro aluno (voc? pode criar a contrata??o depois).',
      to: '/app/alunos/novo',
      cta: alunoStep === 'done' ? 'Ver alunos' : 'Cadastrar aluno',
    },
    {
      id: 'aula',
      label: 'Agendar primeira aula',
      status: aulasStatus,
      description: aulasStatus === 'done'
        ? `${aulasCount ?? 0} aula(s) cadastrada(s).`
        : aulasStatus === 'error'
          ? 'N?o foi poss?vel verificar as aulas.'
          : 'Com modalidade e aluno com contrata??o ativa, agende a primeira aula.',
      to: '/app/agenda',
      cta: aulasStatus === 'done' ? 'Abrir agenda' : 'Agendar aula',
    },
  ] as const

  const doneCount = steps.filter((s) => s.status === 'done').length

  return (
    <div className="space-y-6">
      <Card title="In?cio" description="Acompanhe o essencial da sua rotina e acesse as ?reas do Compasso.">
        <p className="text-sm text-[var(--muted)]">
          As pr?vias abaixo ajudam voc? a identificar o que precisa de aten??o. Para detalhes e a??es, acesse cada ?rea.
        </p>
      </Card>

      <Card
        title="Primeiros passos"
        description="Progresso calculado a partir do seu estado real. Voc? pode concluir em qualquer ordem pr?tica, mas a primeira aula depende de aluno e contrata??o."
      >
        <p className="text-sm text-[var(--muted)] mb-3" aria-live="polite">
          {doneCount}/3 etapas conclu?das.
        </p>
        <ol className="space-y-3" aria-label="Passos do onboarding">
          {steps.map((step, index) => (
            <li key={step.id} className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3">
              <span
                className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] text-xs font-bold"
                aria-hidden="true"
                style={{ color: step.status === 'done' ? 'var(--success, #166534)' : 'var(--muted)' }}
              >
                {step.status === 'done' ? '?' : index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[var(--ink)]">{step.label}</p>
                <p className="text-sm text-[var(--muted)]">
                  {step.status === 'loading' ? 'Verificando...' : step.description}
                </p>
                <p className="mt-2">
                  <Link className="link-inline font-bold" to={step.to}>{step.cta}</Link>
                </p>
              </div>
            </li>
          ))}
        </ol>
        <Notice variant="info" className="mt-4">
          A publica??o da p?gina p?blica ? opcional e n?o bloqueia o agendamento da primeira aula.
        </Notice>
      </Card>

      <section aria-label="Pr?vias das ?reas" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <article className="card p-5">
          <h2 className="text-lg font-semibold text-[var(--ink)]">Agenda</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">Consulte suas aulas e organize a rotina.</p>
          <p className="mt-4">
            <Link className="link-inline font-bold" to="/app/agenda">Abrir agenda</Link>
          </p>
        </article>

        <article className="card p-5">
          <h2 className="text-lg font-semibold text-[var(--ink)]">Financeiro</h2>
          {financeiroLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando pr?via financeira...</p>
          ) : financeiroError ? (
            <p className="mt-2 text-sm text-[var(--error)]">N?o foi poss?vel carregar a pr?via financeira.</p>
          ) : financeiro ? (
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--muted)]">Recebido no m?s</dt>
                <dd className="font-semibold text-[var(--ink)]">{formatCurrency(financeiro.totalRecebido)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--muted)]">Cobran?as em atraso</dt>
                <dd className="font-semibold text-[var(--ink)]">{financeiro.quantidadeCobrancasEmAtraso}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Sem dados financeiros dispon?veis.</p>
          )}
          <p className="mt-4">
            <Link className="link-inline font-bold" to="/app/financeiro">Abrir financeiro</Link>
          </p>
        </article>

        <article className="card p-5">
          <h2 className="text-lg font-semibold text-[var(--ink)]">Alunos</h2>
          {alunosLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando pr?via de alunos...</p>
          ) : alunosError ? (
            <p className="mt-2 text-sm text-[var(--error)]">N?o foi poss?vel carregar a pr?via de alunos.</p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">
              {alunosTotal === 0 ? 'Nenhum aluno cadastrado ainda.' : `${alunosTotal} aluno(s) cadastrado(s).`}
            </p>
          )}
          <p className="mt-4">
            <Link className="link-inline font-bold" to="/app/alunos">Abrir alunos</Link>
          </p>
        </article>

        <article className="card p-5">
          <h2 className="text-lg font-semibold text-[var(--ink)]">P?gina p?blica</h2>
          {publicLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando pr?via da p?gina p?blica...</p>
          ) : publicError ? (
            <p className="mt-2 text-sm text-[var(--error)]">N?o foi poss?vel carregar a pr?via da p?gina p?blica.</p>
          ) : publicProfile ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              Status: <span className="font-semibold text-[var(--ink)]">{publicProfile.publicado ? 'Publicada' : 'N?o publicada'}</span>
              {publicProfile.slug ? ` ? /p/${publicProfile.slug}` : ''}
            </p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Sem dados da p?gina p?blica.</p>
          )}
          <p className="mt-4">
            <Link className="link-inline font-bold" to="/app/pagina-publica">Abrir p?gina p?blica</Link>
          </p>
        </article>

        <article className="card p-5">
          <h2 className="text-lg font-semibold text-[var(--ink)]">Indicadores</h2>
          {indicators.isLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando indicadores...</p>
          ) : indicators.error ? (
            <p className="mt-2 text-sm text-[var(--error)]">N?o foi poss?vel carregar indicadores.</p>
          ) : indicators.data ? (
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Visitas</dt><dd className="font-semibold text-[var(--ink)]">{indicators.data.totalVisitas}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Cliques WhatsApp</dt><dd className="font-semibold text-[var(--ink)]">{indicators.data.totalCliques}</dd></div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Sem dados de indicadores.</p>
          )}
          <p className="mt-4">
            <Link className="link-inline font-bold" to="/app/indicadores">Abrir indicadores</Link>
          </p>
        </article>
      </section>
    </div>
  )
}
