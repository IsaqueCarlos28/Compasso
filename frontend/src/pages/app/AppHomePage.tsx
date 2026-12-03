import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Notice } from '../../components/ui'
import { usePublicIndicators } from '../../features/agenda/hooks/usePublicIndicators'
import { listAlunos } from '../../features/alunos/services/alunosApi'
import { getCobrancaResumoMensal } from '../../features/financeiro/services/financeiroApi'
import type { CobrancaResumoMensal } from '../../features/financeiro/types'
import { getPublicProfile } from '../../services/api/public-page'
import type { PublicProfile } from '../../types/public-page'

function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function AppHomePage() {
  const currentMonth = useMemo(() => getCurrentMonth(), [])
  const [financeiro, setFinanceiro] = useState<CobrancaResumoMensal | null>(null)
  const [financeiroLoading, setFinanceiroLoading] = useState(true)
  const [financeiroError, setFinanceiroError] = useState<unknown>(null)

  const [alunosTotal, setAlunosTotal] = useState<number | null>(null)
  const [alunosLoading, setAlunosLoading] = useState(true)
  const [alunosError, setAlunosError] = useState<unknown>(null)

  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null)
  const [publicLoading, setPublicLoading] = useState(true)
  const [publicError, setPublicError] = useState<unknown>(null)

  const indicators = usePublicIndicators()

  useEffect(() => {
    let active = true
    void getCobrancaResumoMensal(currentMonth)
      .then((data) => {
        if (active) setFinanceiro(data)
      })
      .catch((err) => {
        if (active) setFinanceiroError(err)
      })
      .finally(() => {
        if (active) setFinanceiroLoading(false)
      })
    return () => {
      active = false
    }
  }, [currentMonth])

  useEffect(() => {
    let active = true
    void listAlunos({ page: 0, size: 1 })
      .then((data) => {
        if (active) setAlunosTotal(data.totalElements)
      })
      .catch((err) => {
        if (active) setAlunosError(err)
      })
      .finally(() => {
        if (active) setAlunosLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    void getPublicProfile()
      .then((data) => {
        if (active) setPublicProfile(data)
      })
      .catch((err) => {
        if (active) setPublicError(err)
      })
      .finally(() => {
        if (active) setPublicLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const onboardingSteps = [
    { id: 'modalidade', label: 'Criar modalidade' },
    { id: 'aluno', label: 'Cadastrar aluno' },
    { id: 'aula', label: 'Agendar primeira aula' },
  ]

  return (
    <div className="space-y-6">
      <Card title="Início" description="Acompanhe o essencial da sua rotina e acesse as áreas do Compasso.">
        <p className="text-sm text-[var(--muted)]">
          As prévias abaixo ajudam você a identificar o que precisa de atenção. Para detalhes e ações, acesse cada área.
        </p>
      </Card>

      <Card
        title="Primeiros passos"
        description="Estrutura inicial para configurar sua conta. O progresso real será habilitado na etapa de onboarding."
      >
        <ol className="space-y-3" aria-label="Passos do onboarding">
          {onboardingSteps.map((step, index) => (
            <li key={step.id} className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3">
              <span
                className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] text-xs font-bold text-[var(--muted)]"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <div>
                <p className="font-semibold text-[var(--ink)]">{step.label}</p>
                <p className="text-sm text-[var(--muted)]">Etapa disponível quando o fluxo de onboarding for ativado.</p>
              </div>
            </li>
          ))}
        </ol>
        <Notice variant="info" className="mt-4">
          Este bloco é uma prévia visual. Nenhuma etapa é marcada como concluída automaticamente nesta versão.
        </Notice>
      </Card>

      <section aria-label="Prévias das áreas" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
                <dd className="font-semibold text-[var(--ink)]">{financeiro.quantidadeCobrancasEmAtraso}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Sem dados financeiros disponíveis.</p>
          )}
          <p className="mt-4">
            <Link className="link-inline font-bold" to="/app/financeiro">Abrir financeiro</Link>
          </p>
        </article>

        <article className="card p-5">
          <h2 className="text-lg font-semibold text-[var(--ink)]">Alunos</h2>
          {alunosLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando prévia de alunos...</p>
          ) : alunosError ? (
            <p className="mt-2 text-sm text-[var(--error)]">Não foi possível carregar a prévia de alunos.</p>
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
          <h2 className="text-lg font-semibold text-[var(--ink)]">Página pública</h2>
          {publicLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando prévia da página pública...</p>
          ) : publicError ? (
            <p className="mt-2 text-sm text-[var(--error)]">Não foi possível carregar a prévia da página pública.</p>
          ) : publicProfile ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              Status: <span className="font-semibold text-[var(--ink)]">{publicProfile.publicado ? 'Publicada' : 'Não publicada'}</span>
              {publicProfile.slug ? ` · /p/${publicProfile.slug}` : ''}
            </p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Sem dados da página pública.</p>
          )}
          <p className="mt-4">
            <Link className="link-inline font-bold" to="/app/pagina-publica">Abrir página pública</Link>
          </p>
        </article>

        <article className="card p-5">
          <h2 className="text-lg font-semibold text-[var(--ink)]">Indicadores</h2>
          {indicators.isLoading ? (
            <p className="mt-2 text-sm text-[var(--muted)]" role="status">Carregando indicadores...</p>
          ) : indicators.error ? (
            <p className="mt-2 text-sm text-[var(--error)]">Não foi possível carregar indicadores.</p>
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