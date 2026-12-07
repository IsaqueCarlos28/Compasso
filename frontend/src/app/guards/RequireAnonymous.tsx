import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Notice } from '../../components/ui'
import { useSession } from '../providers/sessionContext'

interface RequireAnonymousLocationState {
  from?: unknown
}

interface SafeRedirectLocation {
  pathname: string
  search: string
  hash: string
}

function getSafeRedirectLocation(from: unknown): SafeRedirectLocation | null {
  if (!from || typeof from !== 'object') return null
  const candidate = from as { pathname?: unknown; search?: unknown; hash?: unknown }
  if (typeof candidate.pathname !== 'string') return null

  const pathname = candidate.pathname
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return null
  if (pathname.includes('\\')) return null

  const search = typeof candidate.search === 'string' ? candidate.search : ''
  const hash = typeof candidate.hash === 'string' ? candidate.hash : ''
  if (search && !search.startsWith('?')) return null
  if (hash && !hash.startsWith('#')) return null

  return { pathname, search, hash }
}

function toRedirectPath(location: SafeRedirectLocation) {
  return `${location.pathname}${location.search}${location.hash}`
}

export function RequireAnonymous() {
  const { status, user } = useSession()
  const location = useLocation()
  const state = location.state as RequireAnonymousLocationState | null
  const safeRedirect = getSafeRedirectLocation(state?.from)
  const redirectPath = safeRedirect ? toRedirectPath(safeRedirect) : '/app'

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

  if (status === 'authenticated' && user) {
    if (!user.termosAceitos) {
      return (
        <Navigate
          to="/app/aceite-legal"
          replace
          state={safeRedirect ? { from: safeRedirect } : undefined}
        />
      )
    }
    return <Navigate to={redirectPath} replace />
  }

  return <Outlet />
}
