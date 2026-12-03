import { useEffect, useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { Notice } from '../../components/ui'
import { getPublicPage, registerPublicEvent } from '../../services/api/public-page'
import type { ApiError } from '../../types/api'
import type { PublicPage } from '../../types/public-page'
import { PublicHeader } from './PublicHeader'
import { PublicPageContent } from './PublicPageContent'
import { VLibrasWidget } from './VLibrasWidget'
import { usePublicTheme, type PublicPageTheme } from './usePublicTheme'

interface PublicPageStatusProps {
  children: ReactNode
  theme: PublicPageTheme
  onToggleTheme: () => void
}

function PublicPageStatus({ children, theme, onToggleTheme }: PublicPageStatusProps) {
  return (
    <div className="public-page min-h-screen" data-theme={theme}>
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-[var(--ink)]"
      >
        Pular para o conteúdo
      </a>
      <PublicHeader theme={theme} onToggleTheme={onToggleTheme} />
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-16 sm:px-6"
      >
        {children}
      </main>
      <VLibrasWidget />
    </div>
  )
}

export function PublicPageBySlug() {
  const { slug } = useParams<{ slug: string }>()
  const { theme, toggleTheme } = usePublicTheme()
  const [page, setPage] = useState<PublicPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!slug) {
        setError('Página não encontrada.')
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)
      try {
        const data = await getPublicPage(slug)
        if (!active) return
        setPage(data)
        void registerPublicEvent(slug, 'VISITA').catch(() => undefined)
      } catch (err) {
        if (!active) return
        const apiError = err as ApiError
        if (apiError?.status === 404) setError('Esta página pública não está disponível.')
        else setError(apiError?.problem?.detail ?? 'Não foi possível carregar a página pública.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [slug])

  if (loading) {
    return (
      <PublicPageStatus theme={theme} onToggleTheme={toggleTheme}>
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-10 text-center shadow-[var(--shadow)]">
          <p role="status" className="text-sm text-[var(--muted)]">
            Carregando página pública...
          </p>
        </div>
      </PublicPageStatus>
    )
  }

  if (error || !page) {
    return (
      <PublicPageStatus theme={theme} onToggleTheme={toggleTheme}>
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow)] sm:p-10">
          <h1 className="text-2xl text-[var(--ink)]">Página pública</h1>
          <Notice variant="warning" title="Página indisponível" className="mt-4">
            {error ?? 'Página não encontrada.'}
          </Notice>
        </div>
      </PublicPageStatus>
    )
  }

  return (
    <PublicPageContent
      page={page}
      theme={theme}
      onToggleTheme={toggleTheme}
      onWhatsAppClick={() => {
        if (slug) void registerPublicEvent(slug, 'CLIQUE_WHATSAPP').catch(() => undefined)
      }}
    />
  )
}
