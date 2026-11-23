import { useCallback, useEffect, useState } from 'react'

export type Theme = 'claro' | 'escuro'

const STORAGE_KEY = 'compasso-theme'

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.theme
    if (attr === 'claro' || attr === 'escuro') return attr
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (stored === 'claro' || stored === 'escuro') return stored
    } catch {
      // Ignora indisponibilidade de armazenamento.
    }
  }
  return 'claro'
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Ignora indisponibilidade de armazenamento.
    }
  }, [theme])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => (current === 'claro' ? 'escuro' : 'claro'))
  }, [])

  return { theme, setTheme, toggleTheme, isDark: theme === 'escuro' }
}
