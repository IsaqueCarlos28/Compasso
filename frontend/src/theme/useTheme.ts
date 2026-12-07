import { useCallback, useContext, useEffect, useState } from 'react'
import {
  THEME_STORAGE_KEY,
  ThemeContext,
  resolveInitialTheme,
  type Theme,
} from './ThemeContext'

export type { Theme }
export { ThemeProvider } from './ThemeProvider'

export function useTheme() {
  const context = useContext(ThemeContext)
  const [localTheme, setLocalTheme] = useState<Theme>(resolveInitialTheme)

  useEffect(() => {
    if (context) return
    document.documentElement.dataset.theme = localTheme
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, localTheme)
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
