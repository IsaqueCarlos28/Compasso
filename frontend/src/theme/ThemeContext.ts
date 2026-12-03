import { createContext } from 'react'

export type Theme = 'claro' | 'escuro'

export interface ThemeContextValue {
  theme: Theme
  setTheme: (next: Theme) => void
  toggleTheme: () => void
  isDark: boolean
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)
