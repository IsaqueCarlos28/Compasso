import { useCallback, useEffect, useState } from 'react'
import { listCobrancasPrevistasPlano, listModalidadesCatalogo, listPlanosAluno } from '../services/alunosApi'
import type { CobrancaPrevistaApi, PlanoApi } from '../types'

export interface CobrancasPrevistasGrupo {
  plano: PlanoApi
  modalidadeNome: string | null
  previstas: CobrancaPrevistaApi[]
}

/**
 * Cobranças mensais previstas das contratações ativas do aluno. Os ciclos e vencimentos vêm do backend;
 * o frontend não recalcula nada. O nome da modalidade é opcional: se a lista de modalidades falhar, segue sem ele.
 */
export function useCobrancasPrevistasAluno(alunoId: string | undefined, quantidade = 3) {
  const [grupos, setGrupos] = useState<CobrancasPrevistasGrupo[] | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [settled, setSettled] = useState<{ id: string; reloadKey: number } | null>(null)

  useEffect(() => {
    if (!alunoId) {
      setGrupos(null)
      setError(null)
      setSettled(null)
      return
    }
    const id = alunoId
    let active = true
    async function load() {
      try {
        const planos = await listPlanosAluno(id)
        const mensaisAtivos = planos.filter((p) => p.status === 'ATIVO' && p.frequenciaCobranca === 'MENSAL')
        const [previstasPorPlano, modalidades] = await Promise.all([
          Promise.all(mensaisAtivos.map((p) => listCobrancasPrevistasPlano(p.id, quantidade))),
          mensaisAtivos.length > 0 ? listModalidadesCatalogo().catch(() => null) : Promise.resolve(null),
        ])
        if (!active) return
        setGrupos(
          mensaisAtivos.map((plano, index) => ({
            plano,
            modalidadeNome: modalidades?.find((m) => m.id === plano.modalidadeId)?.nome ?? null,
            previstas: previstasPorPlano[index] ?? [],
          })),
        )
        setError(null)
      } catch (err) {
        if (!active) return
        setGrupos(null)
        setError(err)
      } finally {
        if (active) setSettled({ id, reloadKey })
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [alunoId, quantidade, reloadKey])

  const refetch = useCallback(() => {
    setSettled(null)
    setError(null)
    setReloadKey((v) => v + 1)
  }, [])

  const isCurrent = Boolean(alunoId && settled?.id === alunoId && settled.reloadKey === reloadKey)

  return {
    grupos: isCurrent ? grupos : null,
    isLoading: Boolean(alunoId) && !isCurrent,
    error: isCurrent ? error : null,
    refetch,
  }
}
