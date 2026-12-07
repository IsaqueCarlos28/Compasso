import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { ThemeProvider, useTheme } from '../src/theme/useTheme'

function Probe() {
  const { theme, toggleTheme } = useTheme()
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <button type="button" onClick={toggleTheme}>
        Alternar tema
      </button>
    </div>
  )
}

afterEach(() => {
  cleanup()
  document.documentElement.removeAttribute('data-theme')
  window.localStorage.removeItem('compasso-theme')
})

describe('ThemeProvider', () => {
  it('compartilha estado único entre componentes e persiste preferência', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider initialTheme="claro">
        <Probe />
        <Probe />
      </ThemeProvider>,
    )

    const labels = screen.getAllByTestId('theme')
    expect(labels[0]).toHaveTextContent('claro')
    expect(labels[1]).toHaveTextContent('claro')
    expect(document.documentElement.dataset.theme).toBe('claro')

    const [toggle] = screen.getAllByRole('button', { name: 'Alternar tema' })
    expect(toggle).toBeDefined()
    await user.click(toggle!)

    expect(screen.getAllByTestId('theme')[0]).toHaveTextContent('escuro')
    expect(screen.getAllByTestId('theme')[1]).toHaveTextContent('escuro')
    expect(document.documentElement.dataset.theme).toBe('escuro')
    expect(window.localStorage.getItem('compasso-theme')).toBe('escuro')
  })
})
