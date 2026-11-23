import type { Theme } from '../../theme/useTheme'
import { Button } from './Button'

export interface ThemeToggleProps {
  theme: Theme
  onToggle: () => void
  className?: string
}

export function ThemeToggle({ theme, onToggle, className = '' }: ThemeToggleProps) {
  const isDark = theme === 'escuro'

  return (
    <Button
      variant="ghost"
      onClick={onToggle}
      className={className}
      aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
      title={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
    >
      <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
      <span className="hidden sm:inline">{isDark ? 'Tema claro' : 'Tema escuro'}</span>
    </Button>
  )
}
