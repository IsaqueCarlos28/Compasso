import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AdminLayout, type AdminNavItem } from '../../components/layout/AdminLayout'
import { Button } from '../../components/ui'
import { useSession } from '../providers/sessionContext'

const NAV_ITEMS: AdminNavItem[] = [
  { id: 'visao-geral', label: 'Visão geral', to: '/app' },
  { id: 'agenda', label: 'Agenda', to: '/agenda' },
  { id: 'alunos', label: 'Alunos', to: '/app/alunos' },
  { id: 'financeiro', label: 'Financeiro', to: '/app/financeiro' },
  { id: 'perfil', label: 'Perfil', to: '/app/perfil' },
  { id: 'pagina-publica', label: 'Página pública', to: '/app/pagina-publica' },
  { id: 'conta', label: 'Conta', to: '/app/conta' },
]

const TITLES: Record<string, { title: string; subtitle?: string }> = {
  '/app': {
    title: 'Visão geral',
    subtitle: 'Acompanhe sua conta e acesse as áreas do Compasso.',
  },
  '/agenda': {
    title: 'Agenda',
    subtitle: 'Consulte e organize suas aulas e indicadores.',
  },
  '/app/alunos': {
    title: 'Alunos',
    subtitle: 'Consulte, cadastre e acompanhe seus alunos.',
  },
  '/app/alunos/novo': {
    title: 'Cadastrar aluno',
    subtitle: 'Registre os dados cadastrais do aluno.',
  },
  '/app/financeiro': {
    title: 'Financeiro',
    subtitle: 'Consulte cobranças, registre baixas, cancele pendências e exporte o CSV mensal.',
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
  const header = TITLES[location.pathname] ??
    (location.pathname.startsWith('/app/alunos/')
      ? { title: 'Ficha do aluno', subtitle: 'Consulte e atualize os dados do aluno.' }
      : {
          title: 'Página não encontrada',
          subtitle: 'A página solicitada não existe.',
        })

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
