import { useCallback, useEffect, useRef, useState } from 'react'
import { getCobrancaResumoMensal } from '../services/financeiroApi'
import type { CobrancaResumoMensal } from '../types'

interface UseCobrancaResumoResult {
  data: CobrancaResumoMensal | null
  isLoading: boolean
  isRefreshing: boolean
  error: unknown
  refetch: () => void
}

export function useCobrancaResumo(mes: string): UseCobrancaResumoResult {
  const [data, setData] = useState<CobrancaResumoMensal | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const hasDataRef = useRef(false)
  const dataMesRef = useRef<string | null>(null)
  const errorMesRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true
    setError(null)
    errorMesRef.current = null
    const hasCurrentData = hasDataRef.current && dataMesRef.current === mes
    if (hasCurrentData) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }

    async function load() {
      try {
        const response = await getCobrancaResumoMensal(mes)
        if (!active) return
        setData(response)
        hasDataRef.current = true
        dataMesRef.current = mes
        errorMesRef.current = null
      } catch (err) {
        if (!active) return
        setError(err)
        errorMesRef.current = mes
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
  }, [mes, reloadKey])

  const refetch = useCallback(() => setReloadKey((v) => v + 1), [])

  const isCurrent = dataMesRef.current === mes
  const isCurrentError = errorMesRef.current === mes
  return {
    data: isCurrent ? data : null,
    isLoading: !isCurrent ? (isCurrentError ? false : true) : isLoading,
    isRefreshing: isCurrent ? isRefreshing : false,
    error: isCurrentError ? error : null,
    refetch,
  }
}
