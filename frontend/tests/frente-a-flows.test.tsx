import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'

const USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<App router={router} />)
}

function mockFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      return Promise.resolve(handler(url, init))
    }),
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Frente A flows', () => {
  it('faz logout e retorna para login', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation(() => ({
        matches: true,
        media: '(min-width: 1024px)',
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    )
    let loggedIn = true
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/auth/me')) {
        return new Response(loggedIn ? JSON.stringify(USER) : null, {
          status: loggedIn ? 200 : 401,
          headers: loggedIn ? { 'Content-Type': 'application/json' } : undefined,
        })
      }
      if (url.endsWith('/auth/logout') && method === 'POST') {
        loggedIn = false
        return new Response(null, { status: 204 })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')
    await screen.findByRole('heading', { name: /início/i, level: 1 })
    await user.click(screen.getByRole('button', { name: /sair/i }))
    await waitFor(() => expect(screen.getByRole('heading', { name: /entrar/i })).toBeInTheDocument())
  })

  it('exige aceite legal e registra versões vigentes', async () => {
    const user = userEvent.setup()
    let accepted = false
    const calls: Array<{ url: string; body?: string }> = []
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      calls.push({ url, body: typeof init?.body === 'string' ? init.body : undefined })
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ ...USER, termosAceitos: accepted }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.endsWith('/legal/acceptances') && method === 'POST') {
        accepted = true
        return new Response(null, { status: 204 })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /termos e privacidade/i, level: 1 })).toBeInTheDocument()
    await user.click(screen.getByLabelText(/li e aceito os termos de uso e a política de privacidade vigentes/i))
    await user.click(screen.getByRole('button', { name: /aceitar e continuar/i }))

    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/legal/acceptances') && c.body?.includes('"termosVersao":"1.0"'))).toBe(true)
    })
  })
})
