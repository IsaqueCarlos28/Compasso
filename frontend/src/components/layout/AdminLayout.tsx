import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useTheme } from '../../theme/useTheme'
import { Button } from '../ui/Button'
import { ThemeToggle } from '../ui/ThemeToggle'
import { VLibrasWidget } from '../../pages/public-page/VLibrasWidget'

export interface AdminNavItem {
  id: string
  label: string
  to: string
}

export interface AdminNavSection {
  id: string
  label?: string
  items: AdminNavItem[]
}

export interface AdminLayoutProps {
  title: string
  subtitle?: string
  navSections: AdminNavSection[]
  children: ReactNode
  headerActions?: ReactNode
  footerContent?: ReactNode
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

function isActivePath(pathname: string, to: string) {
  if (to === '/app') return pathname === '/app'
  return pathname === to || pathname.startsWith(`${to}/`)
}

function getSectionRovingId(section: AdminNavSection, activeItemId: string | undefined, current: string | undefined) {
  if (current && section.items.some((item) => item.id === current)) return current
  if (activeItemId && section.items.some((item) => item.id === activeItemId)) return activeItemId
  return section.items[0]?.id ?? ''
}

export function AdminLayout({
  title,
  subtitle,
  navSections,
  children,
  headerActions,
  footerContent,
}: AdminLayoutProps) {
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [isDesktop, setIsDesktop] = useState(getIsDesktop)
  const allItems = navSections.flatMap((section) => section.items)
  const activeItemId = allItems.find((item) => isActivePath(location.pathname, item.to))?.id
  const [rovingBySection, setRovingBySection] = useState<Record<string, string>>(() =>
    Object.fromEntries(navSections.map((section) => [section.id, getSectionRovingId(section, activeItemId, undefined)])),
  )
  const [prevActiveItemId, setPrevActiveItemId] = useState(activeItemId)
  const openButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const asideRef = useRef<HTMLElement>(null)
  const navItemRefs = useRef<Record<string, HTMLAnchorElement | null>>({})
  const wasOpenRef = useRef(false)

  const mobileMenuOpen = menuOpen && !isDesktop
  if (prevActiveItemId !== activeItemId) {
    setPrevActiveItemId(activeItemId)
    if (activeItemId) {
      const sectionWithActive = navSections.find((section) => section.items.some((item) => item.id === activeItemId))
      if (sectionWithActive) {
        setRovingBySection((current) => ({ ...current, [sectionWithActive.id]: activeItemId }))
      }
    }
  }

  const resolvedRovingBySection = Object.fromEntries(
    navSections.map((section) => [section.id, getSectionRovingId(section, activeItemId, rovingBySection[section.id])]),
  ) as Record<string, string>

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

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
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
        const fallbackSection = navSections.find((section) => section.items.some((item) => item.id === activeItemId)) ?? navSections[0]
        const targetId = fallbackSection ? resolvedRovingBySection[fallbackSection.id] : undefined
        if (targetId) navItemRefs.current[targetId]?.focus()
      } else {
        openButtonRef.current?.focus()
      }
    }
    wasOpenRef.current = mobileMenuOpen
  }, [activeItemId, isDesktop, mobileMenuOpen, navSections, resolvedRovingBySection])

  const handleNavigate = () => {
    setMenuOpen(false)
  }

  const focusNavItem = (sectionId: string, index: number) => {
    const section = navSections.find((item) => item.id === sectionId)
    const item = section?.items[index]
    if (!section || !item) return
    setRovingBySection((current) => ({ ...current, [sectionId]: item.id }))
    navItemRefs.current[item.id]?.focus()
  }

  const handleNavKeyDown = (
    event: KeyboardEvent<HTMLAnchorElement>,
    sectionId: string,
    index: number,
    itemsLength: number,
  ) => {
    const lastIndex = itemsLength - 1
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault()
        focusNavItem(sectionId, index >= lastIndex ? 0 : index + 1)
        break
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault()
        focusNavItem(sectionId, index <= 0 ? lastIndex : index - 1)
        break
      case 'Home':
        event.preventDefault()
        focusNavItem(sectionId, 0)
        break
      case 'End':
        event.preventDefault()
        focusNavItem(sectionId, lastIndex)
        break
      default:
        break
    }
  }

  const navHidden = !isDesktop && !menuOpen

  return (
    <div className="app-shell min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <a href="#conteudo-principal" className="skip-link">
        Pular para o conteúdo
      </a>

      <aside
        id="navegacao-administrativa"
        ref={asideRef}
        className={`surface fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[var(--border)] p-4 transition-transform lg:sticky lg:inset-y-auto lg:top-0 lg:z-auto lg:h-screen lg:w-auto lg:translate-x-0 lg:transform-none lg:overflow-y-auto ${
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
          Navegue pelas áreas da conta do professor.
        </p>

        <nav className="mt-6 flex min-h-0 flex-1 flex-col" aria-label="Seções administrativas">
          <div className="space-y-4">
            {navSections.map((section) => (
              <div key={section.id} role="group" aria-label={section.label ?? undefined}>
                {section.label ? (
                  <p className="px-3 pb-1 text-xs font-bold tracking-[0.08em] text-[var(--muted)] uppercase">
                    {section.label}
                  </p>
                ) : null}
                <ul className="space-y-1">
                  {section.items.map((item, index) => {
                    const isCurrent = item.id === activeItemId
                    const isTabStop = item.id === resolvedRovingBySection[section.id]
                    return (
                      <li key={item.id}>
                        <NavLink
                          ref={(node) => {
                            navItemRefs.current[item.id] = node
                          }}
                          to={item.to}
                          end={item.to === '/app'}
                          className="nav-item"
                          aria-current={isCurrent ? 'page' : undefined}
                          tabIndex={isTabStop ? 0 : -1}
                          onFocus={() =>
                            setRovingBySection((current) => ({ ...current, [section.id]: item.id }))
                          }
                          onKeyDown={(event) => handleNavKeyDown(event, section.id, index, section.items.length)}
                          onClick={handleNavigate}
                        >
                          {item.label}
                        </NavLink>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
          {footerContent ? <div className="mt-auto pt-4">{footerContent}</div> : null}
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

      <div
        className="min-w-0"
        aria-hidden={mobileMenuOpen || undefined}
        inert={mobileMenuOpen ? true : undefined}
      >
        <VLibrasWidget />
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
                Compasso
              </p>
              <h1 className="truncate text-xl sm:text-2xl">{title}</h1>
              {subtitle ? <p className="mt-1 hidden text-sm text-[var(--muted)] sm:block">{subtitle}</p> : null}
            </div>
            {headerActions}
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
