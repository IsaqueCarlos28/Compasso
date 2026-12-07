import { useEffect, useState } from 'react'

const LIMITE_SCROLL_PX = 300

function scrollAtual() {
  if (typeof window === 'undefined') return 0
  return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0
}

function prefereMovimentoReduzido() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
}

/**
 * Botão flutuante que aparece somente depois que o visitante rola a página.
 * Fica restrito à página pública e usa as variáveis de tema do contêiner.
 */
export function BackToTopButton() {
  const [visivel, setVisivel] = useState(false)

  useEffect(() => {
    function atualizarVisibilidade() {
      setVisivel(scrollAtual() >= LIMITE_SCROLL_PX)
    }

    atualizarVisibilidade()
    window.addEventListener('scroll', atualizarVisibilidade, { passive: true })
    return () => window.removeEventListener('scroll', atualizarVisibilidade)
  }, [])

  if (!visivel) return null

  return (
    <button
      type="button"
      className="pp-back-to-top"
      aria-label="Voltar ao início"
      title="Voltar ao início"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: prefereMovimentoReduzido() ? 'auto' : 'smooth',
        })
      }
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </svg>
    </button>
  )
}
