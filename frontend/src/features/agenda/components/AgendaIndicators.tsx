import { Card, Notice } from '../../../components/ui'
import type { IndicadoresPublicosApi } from '../types/api'

interface AgendaIndicatorsProps {
  data?: IndicadoresPublicosApi | null
  isLoading?: boolean
  error?: unknown
  onRetry?: () => void
}

function formatInteger(value: number) {
  return new Intl.NumberFormat('pt-BR').format(value)
}

function formatPercent(value: number) {
  return `${new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}%`
}

function getErrorMessage(error: unknown) {
  const status = (error as { status?: number } | null)?.status
  if (status === 401 || status === 403) {
    return 'Seu acesso pode ter expirado. Entre novamente para ver os indicadores.'
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message
  }
  return 'Não foi possível carregar os indicadores. Tente novamente.'
}

export function AgendaIndicators({
  data = null,
  isLoading = false,
  error = null,
  onRetry,
}: AgendaIndicatorsProps) {
  const showError = !isLoading && !!error
  const showData = !isLoading && !error && !!data
  const showEmpty = !isLoading && !error && !data

  const analyticsCards = showData
    ? [
        {
          id: 'visitas',
          label: 'Visitas à página pública',
          value: formatInteger(data.totalVisitas),
          note: 'Total de visitas desde o início, sem identificar quem visitou.',
        },
        {
          id: 'cliques',
          label: 'Cliques no botão do WhatsApp',
          value: formatInteger(data.totalCliques),
          note: 'Total de cliques desde o início, sem identificar quem clicou.',
        },
        {
          id: 'conversao',
          label: 'Visitas que viraram clique',
          value: formatPercent(data.taxaConversao),
          note: 'Cliques no WhatsApp em comparação com o total de visitas.',
        },
      ]
    : []

  return (
    <section aria-labelledby="agenda-indicadores-titulo" className="space-y-4">
      <div>
        <h2 id="agenda-indicadores-titulo" className="text-xl font-semibold">
          Indicadores
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Como as pessoas usam sua página pública. Os números somam todo o período.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-live="polite">
          {['Visitas à página pública', 'Cliques no botão do WhatsApp', 'Visitas que viraram clique'].map(
            (label) => (
              <Card key={label} title={label} as="article" className="h-full">
                <p className="text-sm text-[var(--muted)]">Carregando indicador...</p>
              </Card>
            ),
          )}
        </div>
      ) : null}

      {showError ? (
        <div className="space-y-3">
          <Notice variant="error" title="Erro ao carregar indicadores" live="polite">
            <p>{getErrorMessage(error)}</p>
          </Notice>
          {onRetry ? (
            <button type="button" className="btn btn-secondary" onClick={onRetry}>
              Tentar novamente
            </button>
          ) : null}
        </div>
      ) : null}

      {showEmpty ? (
        <Notice variant="info" title="Indicadores indisponíveis" live="polite">
          <p>Ainda não há números para mostrar.</p>
        </Notice>
      ) : null}

      {showData ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {analyticsCards.map((indicator) => (
            <Card key={indicator.id} title={indicator.label} as="article" className="h-full">
              <p className="text-2xl font-bold text-[var(--ink)]">{indicator.value}</p>
              <p className="mt-2 text-sm text-[var(--muted)]">{indicator.note}</p>
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  )
}
