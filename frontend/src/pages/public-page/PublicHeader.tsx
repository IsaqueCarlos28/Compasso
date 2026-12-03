import type { MouseEvent } from 'react'

export interface PublicHeaderLink {
  id: string
  label: string
}

interface PublicHeaderProps {
  links?: PublicHeaderLink[]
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

export function PublicHeader({ links = [] }: PublicHeaderProps) {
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
      </div>
    </header>
  )
}
