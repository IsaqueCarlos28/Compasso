import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../src/App'

describe('App', () => {
  it('renders the visual foundation shell and sample components', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: /fundação visual do compasso/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ativar tema escuro/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Primário' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toBeInTheDocument()
    expect(screen.getByRole('table', { name: /tabela de demonstração/i })).toBeInTheDocument()
  })
})
