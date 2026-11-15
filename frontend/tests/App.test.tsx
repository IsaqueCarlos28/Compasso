import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../src/App'

describe('App', () => {
  it('renders the frontend foundation placeholder', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: /fundação do frontend pronta para evoluir/i }),
    ).toBeInTheDocument()
  })
})
