import { useEffect, useRef, useState, type ReactNode } from 'react'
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

const DESKTOP_QUERY = '(min-width: 1024px)'

function getIsDesktop() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(DESKTOP_QUERY).matches
}

function getFocusableElements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => !element.hasAttribute('disabled') && element.tabIndex !== -1)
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
  const [isDesktop, setIsDesktop] = useState(getIsDesktop)
  const openButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const asideRef = useRef<HTMLElement>(null)
  const desktopNavRef = useRef<HTMLElement>(null)
  const wasOpenRef = useRef(false)

  const mobileMenuOpen = menuOpen && !isDesktop

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined

    const mediaQuery = window.matchMedia(DESKTOP_QUERY)
    const handleChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches)
      if (event.matches) setMenuOpen(false)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    if (!mobileMenuOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMenuOpen(false)
        return
      }

      if (event.key !== 'Tab' || !asideRef.current) return

      const focusable = getFocusableElements(asideRef.current)
      if (focusable.length === 0) {
        event.preventDefault()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement as HTMLElement | null
      const focusOutsideMenu = !asideRef.current.contains(active)

      if (event.shiftKey) {
        if (active === first || focusOutsideMenu) {
          event.preventDefault()
          last?.focus()
        }
      } else if (active === last || focusOutsideMenu) {
        event.preventDefault()
        first?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileMenuOpen])

  useEffect(() => {
    if (wasOpenRef.current && !mobileMenuOpen) {
      if (isDesktop) {
        desktopNavRef.current?.focus()
      } else {
        openButtonRef.current?.focus()
      }
    }
    wasOpenRef.current = mobileMenuOpen
  }, [isDesktop, mobileMenuOpen])

  const handleNavigate = (id: string) => {
    onNavigate?.(id)
    setMenuOpen(false)
  }

  const navHidden = !isDesktop && !menuOpen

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
        ref={asideRef}
        className={`surface fixed inset-y-0 left-0 z-50 w-72 border-r border-[var(--border)] p-4 transition-transform lg:static lg:z-auto lg:w-auto lg:translate-x-0 lg:transform-none ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navegação administrativa"
        aria-hidden={navHidden || undefined}
        inert={navHidden ? true : undefined}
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
            ref={closeButtonRef}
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

        <nav
          ref={desktopNavRef}
          className="mt-6"
          aria-label="Seções administrativas"
          tabIndex={-1}
        >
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

      {mobileMenuOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          aria-label="Fechar menu de navegação"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="min-w-0" aria-hidden={mobileMenuOpen || undefined} inert={mobileMenuOpen ? true : undefined}>
        <header className="surface sticky top-0 z-30 border-b border-[var(--border)] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              ref={openButtonRef}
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
