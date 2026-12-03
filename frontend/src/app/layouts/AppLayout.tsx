import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AdminLayout, type AdminNavSection } from '../../components/layout/AdminLayout'
import { Button } from '../../components/ui'
import { Notice } from '../../components/ui'
import { useSession } from '../providers/sessionContext'
import type { ApiError } from '../../types/api'

function getErrorMessage(error: unknown) {
  const apiError = error as Partial<ApiError> | null
  const message = apiError?.problem?.detail ?? apiError?.problem?.title ?? apiError?.message
  if (typeof message === 'string' && message.trim()) return message
  return 'Não foi possível encerrar a sessão. Tente novamente.'
}

const NAV_SECTIONS: AdminNavSection[] = [
  {
    id: 'principal',
    items: [{ id: 'inicio', label: 'Início', to: '/app' }],
  },
  {
    id: 'aulas',
    label: 'Aulas',
    items: [
      { id: 'agenda', label: 'Agenda', to: '/app/agenda' },
      { id: 'modalidades', label: 'Modalidades', to: '/app/aulas/modalidades' },
    ],
  },
  {
    id: 'gestao',
    items: [
      { id: 'alunos', label: 'Alunos', to: '/app/alunos' },
      { id: 'financeiro', label: 'Financeiro', to: '/app/financeiro' },
      { id: 'pagina-publica', label: 'Página pública', to: '/app/pagina-publica' },
      { id: 'indicadores', label: 'Indicadores', to: '/app/indicadores' },
    ],
  },
  {
    id: 'conta',
    label: 'Conta',
    items: [{ id: 'meus-dados', label: 'Meus dados', to: '/app/meus-dados' }],
  },
]

const TITLES: Record<string, { title: string; subtitle?: string }> = {
  '/app': {
    title: 'Início',
    subtitle: 'Acompanhe o essencial da sua rotina e acesse as áreas do Compasso.',
  },
  '/agenda': {
    title: 'Agenda',
    subtitle: 'Consulte e organize suas aulas e indicadores.',
  },
  '/app/agenda': {
    title: 'Agenda',
    subtitle: 'Consulte e organize suas aulas e indicadores.',
  },
  '/app/aulas/modalidades': {
    title: 'Modalidades',
    subtitle: 'Consulte e organize modalidades e contratações.',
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
  '/app/meus-dados': {
    title: 'Meus dados',
    subtitle: 'Consulte e atualize seus dados cadastrais.',
  },
  '/app/pagina-publica': {
    title: 'Página pública',
    subtitle: 'Edite, pré-visualize e publique sua página.',
  },
  '/app/indicadores': {
    title: 'Indicadores',
    subtitle: 'Acompanhe o desempenho da sua página pública.',
  },
  '/app/conta': {
    title: 'Configurações',
    subtitle: 'Gerencie aparência, documentos e configurações da conta.',
  },
  '/app/aceite-legal': {
    title: 'Aceite legal',
    subtitle: 'Revise os documentos vigentes para continuar usando o Compasso.',
  },
}

function getHeader(pathname: string) {
  return (
    TITLES[pathname] ??
    (pathname.startsWith('/app/alunos/')
      ? { title: 'Ficha do aluno', subtitle: 'Consulte e atualize os dados do aluno.' }
      : {
          title: 'Página não encontrada',
          subtitle: 'A página solicitada não existe.',
        })
  )
}

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { logout, refresh, user } = useSession()
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const header = getHeader(location.pathname)
  const isFocusedLayout = location.pathname === '/app/aceite-legal'

  async function handleLogout() {
    setLogoutError(null)
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (err) {
      setLogoutError(getErrorMessage(err))
    } finally {
      setLoggingOut(false)
    }
  }

  const accountFooter = (
    <div className="space-y-2 border-t border-[var(--border)] pt-4">
      <p className="px-3 text-xs font-bold tracking-[0.08em] text-[var(--muted)] uppercase">Conta</p>
      <Link className="nav-item" to="/app/conta">
        Configurações
      </Link>
      <Link className="nav-item" to="/politica-privacidade" target="_blank" rel="noreferrer">
        Política de Privacidade
      </Link>
      {user?.email ? (
        <p className="px-3 pt-1 text-xs text-[var(--muted)] break-all">{user.email}</p>
      ) : null}
      <Button variant="ghost" className="w-full justify-start" loading={loggingOut} onClick={() => void handleLogout()}>
        Sair
      </Button>
      {logoutError ? (
        <Notice variant="error" title="Não foi possível sair" className="mt-2">
          <p>{logoutError}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" loading={loggingOut} onClick={() => void handleLogout()}>
              Tentar novamente
            </Button>
            <Button variant="ghost" onClick={() => void refresh()}>
              Verificar sessão
            </Button>
          </div>
        </Notice>
      ) : null}
    </div>
  )

  if (isFocusedLayout) {
    return (
      <div className="app-shell min-h-screen">
        <a href="#conteudo-principal" className="skip-link">
          Pular para o conteúdo
        </a>
        <header className="surface border-b border-[var(--border)] px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-[0.16em] text-[var(--muted)] uppercase">Compasso</p>
              <h1 className="truncate text-xl sm:text-2xl">{header.title}</h1>
              {header.subtitle ? <p className="mt-1 text-sm text-[var(--muted)]">{header.subtitle}</p> : null}
            </div>
          </div>
        </header>
        <main id="conteudo-principal" className="px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-5xl space-y-6">{logoutError ? null : null}<Outlet /></div>
        </main>
      </div>
    )
  }

  return (
    <AdminLayout
      title={header.title}
      subtitle={header.subtitle}
      navSections={NAV_SECTIONS}
      footerContent={accountFooter}
    >
      <Outlet />
    </AdminLayout>
  )
}