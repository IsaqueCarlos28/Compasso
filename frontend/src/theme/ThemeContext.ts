import { createContext } from 'react'

export type Theme = 'claro' | 'escuro'

export const THEME_STORAGE_KEY = 'compasso-theme'

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

export function isTheme(value: string | null | undefined): value is Theme {
  return value === 'claro' || value === 'escuro'
}

/**
 * Tema inicial único da aplicação:
 * 1. atributo já aplicado no documento (evita flash antes da hidratação);
 * 2. preferência salva pelo usuário;
 * 3. preferência do sistema operacional;
 * 4. claro como fallback.
 */
export function resolveInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.theme
    if (isTheme(attr)) return attr
  }

  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (isTheme(stored)) return stored
    } catch {
      // Armazenamento indisponível: segue para a preferência do sistema.
    }
    try {
      if (window.matchMedia?.(DARK_MEDIA_QUERY).matches) return 'escuro'
    } catch {
      // matchMedia indisponível: usa o fallback.
    }
  }

  return 'claro'
}

export interface ThemeContextValue {
  theme: Theme
  setTheme: (next: Theme) => void
  toggleTheme: () => void
  isDark: boolean
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)
