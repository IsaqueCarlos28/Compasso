import { useCallback, useEffect, useState } from 'react'
import { listPlanosAluno } from '../services/alunosApi'
import type { PlanoApi } from '../types'

export function usePlanosAluno(alunoId: string | undefined) {
  const [planos, setPlanos] = useState<PlanoApi[] | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(alunoId))
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!alunoId) {
      setPlanos(null)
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
        const response = await listPlanosAluno(id)
        if (!active) return
        setPlanos(response)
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
  }, [alunoId, reloadKey])

  const refetch = useCallback(() => setReloadKey((v) => v + 1), [])
  return { planos, isLoading, error, refetch }
}
