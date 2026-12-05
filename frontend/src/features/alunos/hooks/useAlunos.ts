import { useCallback, useEffect, useRef, useState } from 'react'
import { listAlunos } from '../services/alunosApi'
import type { AlunoListItemApi, ListAlunosParams, PageResponse } from '../types'

interface UseAlunosResult {
  data: PageResponse<AlunoListItemApi> | null
  isLoading: boolean
  isRefreshing: boolean
  error: unknown
  refetch: () => void
}

export function useAlunos(params: ListAlunosParams): UseAlunosResult {
  const [data, setData] = useState<PageResponse<AlunoListItemApi> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const hasDataRef = useRef(false)

  const { page, size, nome, ativo } = params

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
        const response = await listAlunos({ page, size, nome, ativo })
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
  }, [ativo, nome, page, reloadKey, size])

  const refetch = useCallback(() => setReloadKey((value) => value + 1), [])

  return { data, isLoading, isRefreshing, error, refetch }
}
