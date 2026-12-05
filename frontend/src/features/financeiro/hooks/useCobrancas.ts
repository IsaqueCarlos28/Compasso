import { useCallback, useEffect, useRef, useState } from 'react'
import { listCobrancas } from '../services/financeiroApi'
import type { CobrancaApi, ListCobrancasParams, PageResponse } from '../types'

interface UseCobrancasResult {
  data: PageResponse<CobrancaApi> | null
  isLoading: boolean
  isRefreshing: boolean
  error: unknown
  refetch: () => void
}

export function useCobrancas(params: ListCobrancasParams): UseCobrancasResult {
  const [data, setData] = useState<PageResponse<CobrancaApi> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const hasDataRef = useRef(false)

  const { mes, status, alunoId, alunoNome, page, size, sort } = params

  useEffect(() => {
    let active = true
    setError(null)
    if (hasDataRef.current) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }

    async function load() {
      try {
        const response = await listCobrancas({ mes, status, alunoId, alunoNome, page, size, sort })
        if (!active) return
        setData(response)
        hasDataRef.current = true
      } catch (err) {
        if (!active) return
        setError(err)
      } finally {
        if (active) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [alunoId, alunoNome, mes, page, reloadKey, size, sort, status])

  const refetch = useCallback(() => setReloadKey((v) => v + 1), [])
  return { data, isLoading, isRefreshing, error, refetch }
}
