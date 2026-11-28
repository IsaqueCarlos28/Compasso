import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'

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

const PENDING_USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: false,
}

const ACCEPTED_USER = {
  ...PENDING_USER,
  termosAceitos: true,
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('G2.1 legal acceptance', () => {
  it('blocks protected routes and redirects to legal acceptance preserving destination', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify(PENDING_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /aceite legal/i, level: 1 })).toBeInTheDocument()
  })

  it('registers acceptance 204, refreshes and returns to original route', async () => {
    const user = userEvent.setup()
    let accepted = false
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify(accepted ? ACCEPTED_USER : PENDING_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.endsWith('/legal/acceptances') && init?.method === 'POST') {
        accepted = true
        return new Response(null, { status: 204 })
      }
      if (url.endsWith('/professor')) {
        return new Response(
          JSON.stringify({
            id: '019b9f2d-0000-7000-8000-000000000099',
            nome: 'Maria Silva',
            razaoSocial: 'Maria Silva Aulas ME',
            cnpj: '12345678000195',
            emailContato: null,
            telefoneContato: null,
            instagramUrl: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /aceite legal/i, level: 1 })).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /aceitar e continuar/i }))

    expect(await screen.findByRole('heading', { name: /perfil do professor/i, level: 1 })).toBeInTheDocument()
  })

  it('shows legal version not found on 404', async () => {
    const user = userEvent.setup()
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify(PENDING_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      if (url.endsWith('/legal/acceptances') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            title: 'Not Found',
            status: 404,
            code: 'LEGAL_VERSION_NOT_FOUND',
            detail: 'A versão de documento legal informada não está vigente.',
          }),
          { status: 404, headers: { 'Content-Type': 'application/problem+json' } },
        )
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/aceite-legal')
    expect(await screen.findByRole('heading', { name: /aceite legal/i, level: 1 })).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /aceitar e continuar/i }))

    expect(await screen.findByText(/não está vigente/i)).toBeInTheDocument()
  })
})
