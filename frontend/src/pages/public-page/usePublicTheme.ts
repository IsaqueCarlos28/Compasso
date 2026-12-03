import { useEffect, useState } from 'react'

export type PublicPageTheme = 'claro' | 'escuro'

export const PUBLIC_THEME_STORAGE_KEY = 'compasso.public-page.theme'

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

function lerTemaArmazenado(): PublicPageTheme | null {
  if (typeof window === 'undefined') return null
  try {
    const valor = window.localStorage.getItem(PUBLIC_THEME_STORAGE_KEY)
    return valor === 'claro' || valor === 'escuro' ? valor : null
  } catch {
    return null
  }
}

function temaDoSistema(): PublicPageTheme {
  if (typeof window === 'undefined') return 'claro'
  try {
    return window.matchMedia?.(DARK_MEDIA_QUERY).matches ? 'escuro' : 'claro'
  } catch {
    return 'claro'
  }
}

export function resolverTemaInicial(): PublicPageTheme {
  return lerTemaArmazenado() ?? temaDoSistema()
}

/**
 * Tema da página pública, isolado por um atributo no contêiner da própria
 * página. A escolha fica em uma chave de localStorage exclusiva da página
 * pública, sem alterar o tema global do restante da aplicação.
 */
export function usePublicTheme() {
  const [theme, setTheme] = useState<PublicPageTheme>(resolverTemaInicial)

  useEffect(() => {
    try {
      window.localStorage.setItem(PUBLIC_THEME_STORAGE_KEY, theme)
    } catch {
      // Sem localStorage disponível, o tema continua apenas em memória.
    }
  }, [theme])

  function toggleTheme() {
    setTheme((atual) => (atual === 'escuro' ? 'claro' : 'escuro'))
  }

  return { theme, toggleTheme }
}
