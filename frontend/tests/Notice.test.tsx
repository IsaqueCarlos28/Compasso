import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Notice } from '../src/components/ui/Notice'

describe('Notice', () => {
  it('renders visual variants and keeps static notices out of live regions by default', () => {
    const { rerender } = render(
      <Notice variant="info" title="Info">
        Mensagem informativa
      </Notice>,
    )

    expect(screen.getByText('Info')).toBeInTheDocument()
    expect(screen.getByText('Mensagem informativa').closest('.notice')).toHaveClass('notice-info')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    rerender(
      <Notice variant="error" title="Erro">
        Mensagem de erro
      </Notice>,
    )
    expect(screen.getByText('Mensagem de erro').closest('.notice')).toHaveClass('notice-error')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('supports dynamic announcements when explicitly configured', () => {
    const { rerender } = render(
      <Notice variant="success" live="polite">
        Salvo com sucesso
      </Notice>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Salvo com sucesso')

    rerender(
      <Notice variant="error" live="assertive">
        Falha ao salvar
      </Notice>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao salvar')
  })
})
