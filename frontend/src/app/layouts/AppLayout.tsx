import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AdminLayout, type AdminNavItem } from '../../components/layout/AdminLayout'
import { Button } from '../../components/ui'
import { useSession } from '../providers/sessionContext'

const NAV_ITEMS: AdminNavItem[] = [
  { id: 'visao-geral', label: 'Visão geral', to: '/app' },
  { id: 'agenda', label: 'Agenda', to: '/app/agenda' },
  { id: 'perfil', label: 'Perfil', to: '/app/perfil' },
  { id: 'pagina-publica', label: 'Página pública', to: '/app/pagina-publica' },
  { id: 'conta', label: 'Conta', to: '/app/conta' },
]

const TITLES: Record<string, { title: string; subtitle?: string }> = {
  '/app': {
    title: 'Visão geral',
    subtitle: 'Acompanhe sua conta e acesse as áreas do Compasso.',
  },
  '/app/agenda': {
    title: 'Agenda',
    subtitle: 'Consulte e organize suas aulas e indicadores.',
  },
  '/app/perfil': {
    title: 'Perfil do professor',
    subtitle: 'Consulte e atualize seus dados cadastrais.',
  },
  '/app/pagina-publica': {
    title: 'Página pública',
    subtitle: 'Edite, pré-visualize e publique sua página.',
  },
  '/app/conta': {
    title: 'Conta',
    subtitle: 'Gerencie sessão e configurações da conta.',
  },
  '/app/aceite-legal': {
    title: 'Aceite legal',
    subtitle: 'Revise os documentos vigentes para continuar usando o Compasso.',
  },
}

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { logout, user } = useSession()
  const header = TITLES[location.pathname] ?? {
    title: 'Área administrativa',
    subtitle: 'Compasso',
  }

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <AdminLayout
      title={header.title}
      subtitle={header.subtitle}
      navItems={NAV_ITEMS}
      headerActions={
        <div className="flex items-center gap-2">
          {user?.email ? (
            <span className="hidden text-sm text-[var(--muted)] sm:inline">{user.email}</span>
          ) : null}
          <Button variant="ghost" onClick={() => void handleLogout()}>
            Sair
          </Button>
        </div>
      }
    >
      <Outlet />
    </AdminLayout>
  )
}
