import type { MouseEvent } from 'react'
import type { PublicPageTheme } from './usePublicTheme'

export interface PublicHeaderLink {
  id: string
  label: string
}

interface PublicHeaderProps {
  links?: PublicHeaderLink[]
  theme: PublicPageTheme
  onToggleTheme: () => void
}

function scrollToSection(event: MouseEvent<HTMLAnchorElement>, id: string) {
  const target = document.getElementById(id)
  if (!target) return

  event.preventDefault()
  const reduzirMovimento =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

  target.scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth', block: 'start' })
  window.history.replaceState(window.history.state, '', `#${id}`)
}

function MoonIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2z" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

export function PublicHeader({ links = [], theme, onToggleTheme }: PublicHeaderProps) {
  const escuro = theme === 'escuro'
  const rotuloTema = escuro ? 'Ativar modo claro' : 'Ativar modo noturno'

  return (
    <header className="pp-header w-full">
      <div className="mx-auto flex max-w-5xl flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
        <a
          href="#sobre"
          onClick={(event) => scrollToSection(event, 'sobre')}
          className="pp-header-brand pp-display w-fit text-[13px] font-semibold uppercase tracking-[0.3em]"
        >
          Compasso
        </a>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:justify-end">
          {links.length > 0 ? (
            <nav
              aria-label="Navegação da página pública"
              className="flex flex-wrap items-center gap-x-5 gap-y-1"
            >
              {links.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(event) => scrollToSection(event, link.id)}
                  className="pp-header-link text-[13px] font-medium"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          ) : null}

          <button
            type="button"
            className="pp-theme-toggle ml-auto shrink-0 sm:ml-0"
            aria-label={rotuloTema}
            title={rotuloTema}
            onClick={onToggleTheme}
          >
            {escuro ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>
    </header>
  )
}
