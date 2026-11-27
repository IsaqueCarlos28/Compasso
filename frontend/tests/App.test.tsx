import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'

function renderApp(initialPath = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  return render(<App router={router} />)
}

describe('App', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('redirects root to login and renders the auth shell', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    )

    renderApp('/')

    expect(
      await screen.findByRole('heading', { name: /entrar/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/área do professor/i)).toBeInTheDocument()
  })

  it('renders public legal page route', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    )

    renderApp('/termos')

    expect(
      await screen.findByRole('heading', { name: /termos de uso/i }),
    ).toBeInTheDocument()
  })
})
