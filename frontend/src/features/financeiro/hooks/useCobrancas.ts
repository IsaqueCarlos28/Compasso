import { useCallback, useEffect, useState } from 'react'
import { listCobrancas } from '../services/financeiroApi'
import type { CobrancaApi, ListCobrancasParams, PageResponse } from '../types'

export function useCobrancas(params: ListCobrancasParams) {
  const [data, setData] = useState<PageResponse<CobrancaApi> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const { mes, status, alunoId, page, size, sort } = params

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setError(null)
    async function load() {
      try {
        const response = await listCobrancas({ mes, status, alunoId, page, size, sort })
        if (!active) return
        setData(response)
      } catch (err) {
        if (!active) return
        setError(err)
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [alunoId, mes, page, reloadKey, size, sort, status])

  const refetch = useCallback(() => setReloadKey((v) => v + 1), [])
  return { data, isLoading, error, refetch }
}
