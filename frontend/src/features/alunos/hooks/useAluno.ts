import { useCallback, useEffect, useState } from 'react'
import { getAluno } from '../services/alunosApi'
import type { AlunoApi } from '../types'

interface UseAlunoResult {
  aluno: AlunoApi | null
  isLoading: boolean
  error: unknown
  refetch: () => void
  setAluno: (aluno: AlunoApi | null) => void
}

export function useAluno(alunoId: string | undefined): UseAlunoResult {
  const [aluno, setAluno] = useState<AlunoApi | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [settledId, setSettledId] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (!alunoId) {
      setAluno(null)
      setError(null)
      setSettledId(undefined)
      return
    }

    const id = alunoId
    let active = true

    async function load() {
      try {
        const response = await getAluno(id)
        if (!active) return
        setAluno(response)
        setError(null)
      } catch (err) {
        if (!active) return
        setAluno(null)
        setError(err)
      } finally {
        if (active) setSettledId(id)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [alunoId, reloadKey])

  const refetch = useCallback(() => {
    setSettledId(undefined)
    setError(null)
    setReloadKey((value) => value + 1)
  }, [])

  const currentAluno = alunoId && aluno?.id === alunoId ? aluno : null
  const isLoading = Boolean(alunoId) && settledId !== alunoId

  return {
    aluno: currentAluno,
    isLoading,
    error: settledId === alunoId ? error : null,
    refetch,
    setAluno,
  }
}
