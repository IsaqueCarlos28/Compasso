import { Card, Notice } from '../../../components/ui'
import type { AgendaIndicator } from '../types'
import type { IndicadoresPublicosApi } from '../types/api'

interface AgendaIndicatorsProps {
  indicators?: AgendaIndicator[]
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
    return 'Não foi possível carregar os indicadores. Verifique sua sessão e tente novamente.'
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message
  }
  return 'Não foi possível carregar os indicadores de analytics. Tente novamente.'
}

export function AgendaIndicators({
  indicators,
  data = null,
  isLoading = false,
  error = null,
  onRetry,
}: AgendaIndicatorsProps) {
  const hasOverride = indicators !== undefined
  const showError = !hasOverride && !isLoading && !!error
  const showData = !hasOverride && !isLoading && !error && !!data
  const showEmpty = !hasOverride && !isLoading && !error && !data

  const analyticsCards = showData
    ? [
        {
          id: 'visitas',
          label: 'Visitas à página pública',
          value: formatInteger(data.totalVisitas),
          note: 'Total acumulado de visitas anônimas.',
        },
        {
          id: 'cliques',
          label: 'Cliques no CTA de WhatsApp',
          value: formatInteger(data.totalCliques),
          note: 'Total acumulado de cliques anônimos no CTA.',
        },
        {
          id: 'conversao',
          label: 'Taxa de conversão',
          value: formatPercent(data.taxaConversao),
          note: 'Cliques em relação às visitas, com duas casas decimais.',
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
          Indicadores de Analytics da página pública (totais acumulados, sem filtro por período).
        </p>
      </div>

      {hasOverride ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {indicators.map((indicator) => (
            <Card key={indicator.id} title={indicator.label} as="article" className="h-full">
              <p className="text-2xl font-bold text-[var(--ink)]">{indicator.value}</p>
              {indicator.note ? (
                <p className="mt-2 text-sm text-[var(--muted)]">{indicator.note}</p>
              ) : null}
            </Card>
          ))}
        </div>
      ) : null}

      {!hasOverride && isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-live="polite">
          {['Visitas à página pública', 'Cliques no CTA de WhatsApp', 'Taxa de conversão'].map(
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
          <p>Não há dados de indicadores disponíveis no momento.</p>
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
