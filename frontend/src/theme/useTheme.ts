import { useCallback, useContext, useEffect, useState } from 'react'
import { ThemeContext, type Theme } from './ThemeContext'

export type { Theme }
export { ThemeProvider } from './ThemeProvider'

const STORAGE_KEY = 'compasso-theme'

function isTheme(value: string | null | undefined): value is Theme {
  return value === 'claro' || value === 'escuro'
}

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.theme
    if (isTheme(attr)) return attr
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (isTheme(stored)) return stored
    } catch {
      // Ignora indisponibilidade de armazenamento.
    }
  }
  return 'claro'
}

export function useTheme() {
  const context = useContext(ThemeContext)
  const [localTheme, setLocalTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    if (context) return
    document.documentElement.dataset.theme = localTheme
    try {
      window.localStorage.setItem(STORAGE_KEY, localTheme)
    } catch {
      // Ignora indisponibilidade de armazenamento.
    }
  }, [context, localTheme])

  const setTheme = useCallback((next: Theme) => {
    if (context) {
      context.setTheme(next)
      return
    }
    setLocalTheme(next)
  }, [context])

  const toggleTheme = useCallback(() => {
    if (context) {
      context.toggleTheme()
      return
    }
    setLocalTheme((current) => (current === 'claro' ? 'escuro' : 'claro'))
  }, [context])

  if (context) return context

  return {
    theme: localTheme,
    setTheme,
    toggleTheme,
    isDark: localTheme === 'escuro',
  }
}
