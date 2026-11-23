import { Card } from '../../../components/ui'
import type { AgendaIndicator } from '../types'

interface AgendaIndicatorsProps {
  indicators: AgendaIndicator[]
}

export function AgendaIndicators({ indicators }: AgendaIndicatorsProps) {
  return (
    <section aria-labelledby="agenda-indicadores-titulo" className="space-y-4">
      <div>
        <h2 id="agenda-indicadores-titulo" className="text-xl font-semibold">
          Indicadores
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Área reservada para indicadores do MVP. Valores exibidos como demonstração/indisponíveis nesta etapa.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicators.map((indicator) => (
          <Card key={indicator.id} title={indicator.label} as="article" className="h-full">
            <p className="text-2xl font-bold text-[var(--ink)]">{indicator.value}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">{indicator.note}</p>
          </Card>
        ))}
      </div>
    </section>
  )
}
