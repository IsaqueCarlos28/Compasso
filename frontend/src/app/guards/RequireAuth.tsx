import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Notice } from '../../components/ui'
import { useSession } from '../providers/sessionContext'

export function RequireAuth() {
  const { status, error } = useSession()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="app-shell min-h-screen px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-md">
          <Notice variant="info" title="Carregando sessão">
            Verificando sua autenticação...
          </Notice>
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
