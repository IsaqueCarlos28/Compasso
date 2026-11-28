import { useCallback, useEffect, useState } from 'react'
import { listPlanosAluno } from '../services/alunosApi'
import type { PlanoApi } from '../types'

export function usePlanosAluno(alunoId: string | undefined, refreshKey = 0) {
  const [planos, setPlanos] = useState<PlanoApi[] | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [settled, setSettled] = useState<{ id: string; reloadKey: number } | null>(null)

  useEffect(() => {
    if (!alunoId) {
      setPlanos(null)
      setError(null)
      setSettled(null)
      return
    }
    const id = alunoId
    let active = true
    async function load() {
      try {
        const response = await listPlanosAluno(id)
        if (!active) return
        setPlanos(response)
        setError(null)
      } catch (err) {
        if (!active) return
        setPlanos(null)
        setError(err)
      } finally {
        if (active) setSettled({ id, reloadKey })
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [alunoId, refreshKey, reloadKey])

  const refetch = useCallback(() => {
    setSettled(null)
    setError(null)
    setReloadKey((v) => v + 1)
  }, [])

  const isCurrent = Boolean(alunoId && settled?.id === alunoId && settled.reloadKey === reloadKey)

  return {
    planos: isCurrent ? planos : null,
    isLoading: Boolean(alunoId) && !isCurrent,
    error: isCurrent ? error : null,
    refetch,
  }
}
