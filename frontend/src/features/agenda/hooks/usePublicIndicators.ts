import { useCallback, useEffect, useState } from 'react'
import { getIndicadoresPublicos } from '../services/agendaApi'
import type { IndicadoresPublicosApi } from '../types/api'

interface UsePublicIndicatorsOptions {
  enabled?: boolean
}

interface UsePublicIndicatorsResult {
  data: IndicadoresPublicosApi | null
  isLoading: boolean
  error: unknown
  refetch: () => void
}

function isValidIndicadores(value: unknown): value is IndicadoresPublicosApi {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.totalVisitas === 'number' &&
    Number.isFinite(record.totalVisitas) &&
    record.totalVisitas >= 0 &&
    typeof record.totalCliques === 'number' &&
    Number.isFinite(record.totalCliques) &&
    record.totalCliques >= 0 &&
    typeof record.taxaConversao === 'number' &&
    Number.isFinite(record.taxaConversao) &&
    record.taxaConversao >= 0
  )
}

export function usePublicIndicators({
  enabled = true,
}: UsePublicIndicatorsOptions = {}): UsePublicIndicatorsResult {
  const [data, setData] = useState<IndicadoresPublicosApi | null>(null)
  const [isLoading, setIsLoading] = useState(enabled)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!enabled) {
      setData(null)
      setIsLoading(false)
      setError(null)
      return
    }

    let active = true
    setIsLoading(true)
    setError(null)

    async function load() {
      try {
        const response = await getIndicadoresPublicos()
        if (!active) return
        if (response == null) {
          setData(null)
          return
        }
        if (!isValidIndicadores(response)) {
          throw new Error('Resposta de indicadores inválida.')
        }
        setData(response)
      } catch (err) {
        if (!active) return
        setError(err)
        setData(null)
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [enabled, reloadKey])

  const refetch = useCallback(() => setReloadKey((value) => value + 1), [])

  return { data, isLoading, error, refetch }
}
