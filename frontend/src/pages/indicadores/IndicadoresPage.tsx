import { AgendaIndicators } from '../../features/agenda/components/AgendaIndicators'
import { usePublicIndicators } from '../../features/agenda/hooks/usePublicIndicators'

export function IndicadoresPage() {
  const { data, isLoading, error, refetch } = usePublicIndicators()

  return (
    <div className="space-y-4">
      <AgendaIndicators data={data} isLoading={isLoading} error={error} onRetry={refetch} />
    </div>
  )
}