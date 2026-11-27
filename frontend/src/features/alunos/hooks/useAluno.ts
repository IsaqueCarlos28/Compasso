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
  const [isLoading, setIsLoading] = useState(Boolean(alunoId))
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!alunoId) {
      setAluno(null)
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
        const response = await getAluno(id)
        if (!active) return
        setAluno(response)
      } catch (err) {
        if (!active) return
        setAluno(null)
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

  const refetch = useCallback(() => setReloadKey((value) => value + 1), [])

  return { aluno, isLoading, error, refetch, setAluno }
}
