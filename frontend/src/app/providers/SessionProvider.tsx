import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getCurrentUser, logout as logoutRequest } from '../../services/api/auth'
import type { ApiError } from '../../types/api'
import type { CurrentUser } from '../../types/auth'
import { SessionContext, type SessionStatus } from './sessionContext'

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'status' in error) {
    const apiError = error as ApiError
    if (apiError.status === 401) return null
    return apiError.problem?.detail ?? apiError.problem?.title ?? apiError.message
  }
  if (error instanceof Error) return error.message
  return 'Não foi possível verificar a sessão.'
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading')
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
      setStatus('authenticated')
      return currentUser
    } catch (err) {
      const apiError = err as ApiError
      if (apiError?.status === 401) {
        setUser(null)
        setStatus('anonymous')
        return null
      }
      setUser(null)
      setStatus('anonymous')
      setError(getErrorMessage(err))
      return null
    }
  }, [])

  const clearSession = useCallback(() => {
    setUser(null)
    setError(null)
    setStatus('anonymous')
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } finally {
      clearSession()
    }
  }, [clearSession])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo(
    () => ({ status, user, error, refresh, logout, clearSession }),
    [status, user, error, refresh, logout, clearSession],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
