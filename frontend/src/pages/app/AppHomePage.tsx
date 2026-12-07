import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui'
import { apiRequest } from '../../services/api'
import type { PageResponse } from '../../features/alunos/types/api'
import { usePublicIndicators } from '../../features/agenda/hooks/usePublicIndicators'
import type { IndicadoresPublicosApi } from '../../features/agenda/types/api'

interface PublicProfile {
  publicado: boolean
  slug?: string | null
}

interface FinanceiroResumo {
  totalRecebido: number
  distribuicaoVencimento: {
    pago: { quantidade: number }
    pendente: { quantidade: number }
    emAtraso: { quantidade: number }
  }
}

function monthRef(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

function startOfWeekMondayISO(date = new Date()): string {
  const d = new Date(date)
  const day = d.getDay() // 0=Dom
  const diff = (day === 0 ? -6 : 1) - day
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d.toISOString().slice(0, 10)
}

function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00`)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function AppHomePage() {
  const indicators = usePublicIndicators()
  const [alunosTotal, setAlunosTotal] = useState<number | null>(null)
  const [alunosLoading, setAlunosLoading] = useState(true)
  const [alunosError, setAlunosError] = useState(false)

  const [financeiro, setFinanceiro] = useState<FinanceiroResumo | null>(null)
  const [financeiroLoading, setFinanceiroLoading] = useState(true)
  const [financeiroError, setFinanceiroError] = useState(false)

  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null)
  const [publicLoading, setPublicLoading] = useState(true)
  const [publicError, setPublicError] = useState(false)

  const [modalidadesCount, setModalidadesCount] = useState<number | null>(null)
  const [modalidadesLoading, setModalidadesLoading] = useState(true)
  const [modalidadesError, setModalidadesError] = useState(false)

  const [aulasCount, setAulasCount] = useState<number | null>(null)
  const [aulasLoading, setAulasLoading] = useState(true)
  const [aulasError, setAulasError] = useState(false)

  useEffect(() => {
    void apiRequest<PageResponse<unknown>>('/alunos?page=0&size=1')
      .then((data) => {
        setAlunosTotal(data.totalElements ?? data.content.length)
      })
      .catch(() => setAlunosError(true))
      .finally(() => setAlunosLoading(false))

    void apiRequest<FinanceiroResumo>(`/cobrancas/resumo?mes=${monthRef()}`)
      .then(setFinanceiro)
      .catch(() => setFinanceiroError(true))
      .finally(() => setFinanceiroLoading(false))

    void apiRequest<PublicProfile>('/professor/pagina-publica')
      .then(setPublicProfile)
      .catch(() => setPublicError(true))
      .finally(() => setPublicLoading(false))

    void apiRequest<Array<{ id: string }>>('/professor/modalidades')
      .then((data) => {
        setModalidadesCount(data.length)
      })
      .catch(() => setModalidadesError(true))
      .finally(() => setModalidadesLoading(false))

    const inicio = startOfWeekMondayISO(new Date())
    const fim = addDaysISO(inicio, 6)
    void apiRequest<PageResponse<{ id: string }>>(`/aulas?inicio=${encodeURIComponent(inicio)}&fim=${encodeURIComponent(fim)}&page=0&size=1&sort=inicioEm,asc`)
      .then((data) => {
        const total = data.totalElements ?? data.content.length
        setAulasCount(total)
      })
      .catch(() => setAulasError(true))
      .finally(() => setAulasLoading(false))
  }, [])

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)

  const visitas = (indicators.data as IndicadoresPublicosApi | null)?.totalVisitas ?? 0

  type StepStatus = 'loading' | 'done' | 'todo' | 'error'
  const alunoStep: StepStatus = alunosLoading ? 'loading' : alunosError ? 'error' : (alunosTotal ?? 0) > 0 ? 'done' : 'todo'
  const modalidadesStep: StepStatus = modalidadesLoading ? 'loading' : modalidadesError ? 'error' : (modalidadesCount ?? 0) > 0 ? 'done' : 'todo'
  const aulasStep: StepStatus = aulasLoading ? 'loading' : aulasError ? 'error' : (aulasCount ?? 0) > 0 ? 'done' : 'todo'

  const onboarding = [
    {
      id: 'modalidade',
      title: 'Cadastrar modalidade',
      status: modalidadesStep,
      description:
        modalidadesStep === 'done'
          ? `${modalidadesCount ?? 0} modalidade(s) cadastrada(s).`
          : modalidadesStep === 'error'
            ? 'Não foi possível verificar as modalidades.'
            : 'Cadastre a primeira modalidade do seu catálogo interno.',
      to: '/app/aulas/modalidades',
      cta: modalidadesStep === 'done' ? 'Ver modalidades' : 'Criar modalidade',
    },
    {
      id: 'aluno',
      title: 'Cadastrar aluno',
      status: alunoStep,
      description:
        alunoStep === 'done'
          ? `${alunosTotal ?? 0} aluno(s) cadastrado(s).`
          : alunoStep === 'error'
            ? 'Não foi possível verificar os alunos.'
            : 'Cadastre seu primeiro aluno (você pode criar a contratação depois).',
      to: '/app/alunos',
      cta: alunoStep === 'done' ? 'Ver alunos' : 'Cadastrar aluno',
    },
    {
      id: 'aula',
      title: 'Agendar primeira aula',
      status: aulasStep,
      description:
        aulasStep === 'done'
          ? `${aulasCount ?? 0} aula(s) cadastrada(s).`
          : aulasStep === 'error'
            ? 'Não foi possível verificar as aulas.'
            : 'Com modalidade e aluno com contratação ativa, agende a primeira aula.',
      to: '/app/agenda',
      cta: aulasStep === 'done' ? 'Abrir agenda' : 'Agendar aula',
    },
  ] as const
  const doneCount = onboarding.filter((s) => s.status === 'done').length

  return (
    <div className="space-y-6">
      <Card title="Início" description="Acompanhe o essencial da sua rotina e acesse as áreas do Compasso.">
        <p className="text-sm text-[var(--muted)]">
          As prévias abaixo ajudam você a identificar o que precisa de atenção. Para detalhes e ações, acesse cada área.
        </p>
      </Card>

      <Card
        title="Primeiros passos"
        description="Progresso calculado a partir do seu estado real. Você pode concluir em qualquer ordem prática, mas a primeira aula depende de aluno e contratação."
      >
        <p className="text-sm text-[var(--muted)]" aria-live="polite">
          {doneCount}/3 etapas concluídas.
        </p>
        <ol className="mt-4 space-y-3">
          {onboarding.map((step, index) => (
            <li key={step.id} className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border)] p-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-3">
                <span
                  className="mt-0.5 inline-flex h-6 w-6 flex-none items-center justify-center rounded-full border border-[var(--border)] text-xs font-bold"
                  style={{ color: step.status === 'done' ? 'var(--success, #166534)' : 'var(--muted)' }}
                  aria-hidden="true"
                >
                  {step.status === 'done' ? '✓' : index + 1}
                </span>
                <div>
                  <p className="font-semibold text-[var(--ink)]">{step.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {step.status === 'loading' ? 'Verificando...' : step.description}
                  </p>
                </div>
              </div>
              <Link className="link-inline self-start font-bold" to={step.to}>
                {step.cta}
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-[var(--muted)]">
          A publicação da página pública é opcional e não bloqueia o agendamento da primeira aula.
        </p>
      </Card>

      <section aria-label="Prévias das áreas" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <article className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-[var(--ink)]">Agenda</h2>
            <Link className="link-inline text-sm font-bold" to="/app/agenda">Abrir</Link>
          </div>
          <p className="mt-2 text-sm text-[var(--muted)]">Veja a semana, a lista de aulas e os detalhes da agenda.</p>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-[var(--ink)]">Financeiro</h2>
            <Link className="link-inline text-sm font-bold" to="/app/financeiro">Abrir</Link>
          </div>
          {financeiroLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando prévia financeira...</p>
          ) : financeiroError ? (
            <p className="mt-2 text-sm text-[var(--error)]">Não foi possível carregar a prévia financeira.</p>
          ) : financeiro ? (
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--muted)]">Recebido no mês</dt>
                <dd className="font-semibold text-[var(--ink)]">{formatCurrency(financeiro.totalRecebido)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--muted)]">Cobranças em atraso</dt>
                <dd className="font-semibold text-[var(--ink)]">{financeiro.distribuicaoVencimento.emAtraso.quantidade}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Sem dados financeiros disponíveis.</p>
          )}
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-[var(--ink)]">Alunos</h2>
            <Link className="link-inline text-sm font-bold" to="/app/alunos">Abrir</Link>
          </div>
          {alunosLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando prévia de alunos...</p>
          ) : alunosError ? (
            <p className="mt-2 text-sm text-[var(--error)]">Não foi possível carregar a prévia de alunos.</p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">
              {alunosTotal === 0 ? 'Nenhum aluno cadastrado ainda.' : `${alunosTotal} aluno(s) cadastrado(s).`}
            </p>
          )}
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-[var(--ink)]">Página pública</h2>
            <Link className="link-inline text-sm font-bold" to="/app/pagina-publica">Abrir</Link>
          </div>
          {publicLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando prévia da página pública...</p>
          ) : publicError ? (
            <p className="mt-2 text-sm text-[var(--error)]">Não foi possível carregar a prévia da página pública.</p>
          ) : publicProfile ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              Status: <span className="font-semibold text-[var(--ink)]">{publicProfile.publicado ? 'Publicada' : 'Não publicada'}</span>
              {publicProfile.slug ? ` • /p/${publicProfile.slug}` : ''}
            </p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Sem dados da página pública.</p>
          )}
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-[var(--ink)]">Indicadores</h2>
            <Link className="link-inline text-sm font-bold" to="/app/indicadores">Abrir</Link>
          </div>
          {indicators.isLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando indicadores...</p>
          ) : indicators.error ? (
            <p className="mt-2 text-sm text-[var(--error)]">Não foi possível carregar indicadores.</p>
          ) : indicators.data ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              <span className="font-semibold text-[var(--ink)]">{visitas}</span> visita(s) registradas.
            </p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Sem indicadores disponíveis.</p>
          )}
        </article>
      </section>
    </div>
  )
}
