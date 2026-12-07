import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button } from '../../components/ui'
import { Notice } from '../../components/ui'
import { useSession } from '../providers/sessionContext'

export function RequireAuth() {
  const { status, error, refresh } = useSession()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="app-shell min-h-screen px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-md">
          <Notice variant="info" title="Abrindo o Compasso">
            Estamos conferindo seu acesso...
          </Notice>
        </div>
      </div>
    )
  }

  if (status === 'unavailable') {
    return (
      <div className="app-shell min-h-screen px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-md space-y-4">
          <Notice variant="error" title="Indisponível">
            {error ?? 'Não foi possível conferir seu acesso. Tente novamente.'}
          </Notice>
          <Button onClick={() => void refresh()}>Tentar novamente</Button>
        </div>
      </div>
    )
  }

  if (status === 'anonymous') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, reason: error ? 'session-error' : 'auth-required' }}
      />
    )
  }

  return <Outlet />
}