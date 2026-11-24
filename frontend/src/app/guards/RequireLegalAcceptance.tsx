import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSession } from '../providers/sessionContext'

export function RequireLegalAcceptance() {
  const { user } = useSession()
  const location = useLocation()

  if (user && !user.termosAceitos) {
    return <Navigate to="/app/aceite-legal" replace state={{ from: location }} />
  }

  return <Outlet />
}
