import { Navigate, Outlet } from 'react-router-dom'
import { Notice } from '../../components/ui'
import { useSession } from '../providers/sessionContext'

export function RequireAnonymous() {
  const { status, user } = useSession()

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

  if (status === 'authenticated' && user) {
    if (!user.termosAceitos) {
      return <Navigate to="/app/aceite-legal" replace />
    }
    return <Navigate to="/app" replace />
  }

  return <Outlet />
}
