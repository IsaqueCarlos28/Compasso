import { useState, type ReactNode } from 'react'
import { useTheme } from '../../theme/useTheme'
import { Button } from '../ui/Button'
import { ThemeToggle } from '../ui/ThemeToggle'

export interface AdminNavItem {
  id: string
  label: string
}

export interface AdminLayoutProps {
  title: string
  subtitle?: string
  navItems: AdminNavItem[]
  activeItemId: string
  onNavigate?: (id: string) => void
  children: ReactNode
}

export function AdminLayout({
  title,
  subtitle,
  navItems,
  activeItemId,
  onNavigate,
  children,
}: AdminLayoutProps) {
  const { theme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleNavigate = (id: string) => {
    onNavigate?.(id)
    setMenuOpen(false)
  }

  return (
    <div className="app-shell min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-[var(--ink)]"
      >
        Pular para o conteúdo
      </a>

      <aside
        id="navegacao-administrativa"
        className={`surface fixed inset-y-0 left-0 z-50 w-72 border-r border-[var(--border)] p-4 transition-transform lg:static lg:z-auto lg:w-auto lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navegação administrativa"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[var(--muted)] uppercase">
              Compasso
            </p>
            <p className="mt-1 font-[Lora,Georgia,serif] text-lg font-semibold text-[var(--ink)]">
              Área administrativa
            </p>
          </div>
          <Button
            variant="ghost"
            className="lg:hidden"
            aria-label="Fechar menu"
            onClick={() => setMenuOpen(false)}
          >
            Fechar
          </Button>
        </div>

        <p className="mt-3 text-xs text-[var(--muted)]">
          Navegação visual de demonstração. Itens não representam rotas funcionais nesta fase.
        </p>

        <nav className="mt-6" aria-label="Seções administrativas">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="nav-item"
                  aria-current={item.id === activeItemId ? 'page' : undefined}
                  onClick={() => handleNavigate(item.id)}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      {menuOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          aria-label="Fechar menu de navegação"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="min-w-0">
        <header className="surface sticky top-0 z-30 border-b border-[var(--border)] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              className="lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="navegacao-administrativa"
              onClick={() => setMenuOpen(true)}
            >
              Menu
            </Button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-[0.16em] text-[var(--muted)] uppercase">
                Fundação visual
              </p>
              <h1 className="truncate text-xl sm:text-2xl">{title}</h1>
              {subtitle ? <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p> : null}
            </div>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </header>

        <main id="conteudo-principal" className="px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-7xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  )
}
