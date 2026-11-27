import { useCallback, useEffect, useState } from 'react'
import { listHistoricoAulas } from '../services/alunosApi'
import type { AulaHistoricoApi, PageResponse } from '../types'

export function useAlunoHistorico(alunoId: string | undefined, page: number, size = 20) {
  const [data, setData] = useState<PageResponse<AulaHistoricoApi> | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(alunoId))
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!alunoId) {
      setData(null)
      setIsLoading(false)
      setError(null)
      return
    }
    const id = alunoId
    let active = true
    setIsLoading(true)
    setError(null)
    async function load() {
      try {
        const response = await listHistoricoAulas(id, { page, size })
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
  }, [alunoId, page, reloadKey, size])

  const refetch = useCallback(() => setReloadKey((v) => v + 1), [])
  return { data, isLoading, error, refetch }
}
