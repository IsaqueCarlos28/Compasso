import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getCurrentUser, logout as logoutRequest } from '../../services/api/auth'
import { clearAllPublicPageDrafts } from '../../pages/public-page/publicPageDraft'
import type { ApiError } from '../../types/api'
import type { CurrentUser } from '../../types/auth'
import { onSessionExpired } from '../../services/api/client'

import { SessionContext, type SessionStatus } from './sessionContext'

function isUnauthorized(error: unknown) {
  const apiError = error as Partial<ApiError> | null
  return apiError?.status === 401 && apiError.problem?.code === 'UNAUTHORIZED'
}

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'status' in error) {
    const apiError = error as ApiError
    if (apiError.status === 401 && apiError.problem?.code === 'UNAUTHORIZED') return null
    return apiError.problem?.detail ?? apiError.problem?.title ?? apiError.message
  }
  if (error instanceof Error) return error.message
  return 'Não foi possível conferir seu acesso. Tente novamente.'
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
      if (isUnauthorized(err)) {
        setUser(null)
        setStatus('anonymous')
        setError(null)
        return null
      }
      setStatus('unavailable')
      setError(getErrorMessage(err))
      return null
    }
  }, [])

  const clearSession = useCallback(() => {
    clearAllPublicPageDrafts()
    setUser(null)
    setError(null)
    setStatus('anonymous')
  }, [])

  const logout = useCallback(async () => {
    let shouldClear = false
    let caughtError: unknown = null
    try {
      await logoutRequest()
      shouldClear = true
    } catch (err) {
      caughtError = err
      if (isUnauthorized(err)) shouldClear = true
    }

    if (shouldClear) {
      clearSession()
      return
    }

    setError(getErrorMessage(caughtError))
    throw caughtError
  }, [clearSession])

  useEffect(() => {
    const unsubscribe = onSessionExpired(() => {
      clearAllPublicPageDrafts()
      setUser(null)
      setError(null)
      setStatus('anonymous')
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh()
  }, [refresh])

  const value = useMemo(
    () => ({ status, user, error, refresh, logout, clearSession }),
    [status, user, error, refresh, logout, clearSession],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}