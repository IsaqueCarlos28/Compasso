import { createContext, useContext } from 'react'
import type { CurrentUser } from '../../types/auth'

export type SessionStatus = 'loading' | 'authenticated' | 'anonymous' | 'unavailable'

export interface SessionContextValue {
  status: SessionStatus
  user: CurrentUser | null
  error: string | null
  refresh: () => Promise<CurrentUser | null>
  logout: () => Promise<void>
  clearSession: () => void
}

export const SessionContext = createContext<SessionContextValue | null>(null)

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession deve ser usado dentro de SessionProvider.')
  }
  return context
}