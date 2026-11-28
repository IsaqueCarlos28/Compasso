import { useCallback, useEffect, useState } from 'react'
import { listHistoricoAulas } from '../services/alunosApi'
import type { AulaHistoricoApi, PageResponse } from '../types'

export function useAlunoHistorico(alunoId: string | undefined, page: number, size = 20, refreshKey = 0) {
  const [data, setData] = useState<PageResponse<AulaHistoricoApi> | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [settled, setSettled] = useState<{ id: string; page: number; size: number; reloadKey: number } | null>(null)

  useEffect(() => {
    if (!alunoId) {
      setData(null)
      setError(null)
      setSettled(null)
      return
    }
    const id = alunoId
    let active = true
    async function load() {
      try {
        const response = await listHistoricoAulas(id, { page, size })
        if (!active) return
        setData(response)
        setError(null)
      } catch (err) {
        if (!active) return
        setData(null)
        setError(err)
      } finally {
        if (active) setSettled({ id, page, size, reloadKey })
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [alunoId, page, refreshKey, reloadKey, size])

  const refetch = useCallback(() => {
    setSettled(null)
    setError(null)
    setReloadKey((v) => v + 1)
  }, [])

  const isCurrent = Boolean(
    alunoId && settled?.id === alunoId && settled.page === page && settled.size === size && settled.reloadKey === reloadKey,
  )

  return {
    data: isCurrent ? data : null,
    isLoading: Boolean(alunoId) && !isCurrent,
    error: isCurrent ? error : null,
    refetch,
  }
}
