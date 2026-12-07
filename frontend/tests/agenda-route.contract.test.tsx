import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'

const AUTH_USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

const PENDING_USER = { ...AUTH_USER, termosAceitos: false }

function mockFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      return Promise.resolve(handler(url, init))
    }),
  )
}

function mockMatchMedia(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<App router={router} />)
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Contrato de rota /agenda (Frente A)', () => {
  it('A: usuário autenticado com aceite acessa /agenda com shell administrativo', async () => {
    mockMatchMedia(true)
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/agenda')

    expect(await screen.findByTestId('agenda-page')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /agenda/i, level: 1 })).toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: /seções administrativas/i }),
    ).toBeInTheDocument()
  })

  it('B: usuário anônimo é redirecionado para login e retorna a /agenda após autenticação', async () => {
    const user = userEvent.setup()
    let authenticated = false
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) {
        return authenticated
          ? new Response(JSON.stringify(AUTH_USER), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            })
          : new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } })
      }
      if (url.endsWith('/auth/login')) {
        authenticated = true
        return new Response(null, { status: 200 })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/agenda')

    expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/entre na sua conta para continuar/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/e-mail/i), 'professor@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByTestId('agenda-page')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /agenda/i, level: 1 })).toBeInTheDocument()
  })

  it('C: usuário autenticado sem aceite legal é enviado ao aceite e retorna a /agenda', async () => {
    const user = userEvent.setup()
    let accepted = false
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify(accepted ? AUTH_USER : PENDING_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.endsWith('/legal/acceptances') && init?.method === 'POST') {
        accepted = true
        return new Response(null, { status: 204 })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/agenda')

    expect(
      await screen.findByRole('heading', { name: /termos e privacidade/i, level: 1 }),
    ).toBeInTheDocument()
    await user.click(
      screen.getByLabelText(/li e aceito os termos de uso e a política de privacidade vigentes/i),
    )
    await user.click(screen.getByRole('button', { name: /aceitar e continuar/i }))

    expect(await screen.findByTestId('agenda-page')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /agenda/i, level: 1 })).toBeInTheDocument()
  })

  it('D: sidebar aponta para /app/agenda, marca item ativo e navega por clique', async () => {
    mockMatchMedia(true)
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')

    const nav = await screen.findByRole('navigation', { name: /seções administrativas/i })
    const agendaLink = within(nav).getByRole('link', { name: 'Agenda' })
    expect(agendaLink).toHaveAttribute('href', '/app/agenda')

    await user.click(agendaLink)

    expect(await screen.findByTestId('agenda-page')).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Agenda' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('E: /app/agenda permanece can?nica preservando proteção', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/agenda')

    expect(await screen.findByTestId('agenda-page')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /agenda/i, level: 1 })).toBeInTheDocument()
  })
})
