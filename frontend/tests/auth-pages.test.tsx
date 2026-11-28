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
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    return Promise.resolve(handler(url, init))
  }))
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Auth pages', () => {
  it('shows generic error on login 401 and does not reveal account existence', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } })
      if (url.endsWith('/auth/login'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401 }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      return new Response(null, { status: 404 })
    })

    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.type(screen.getByLabelText(/e-mail/i), 'pessoa@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'senha-invalida')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByText(/e-mail ou senha inválidos/i)).toBeInTheDocument()
    expect(screen.queryByText(/não existe/i)).not.toBeInTheDocument()
  })

  it('shows verification guidance on login 403', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } })
      if (url.endsWith('/auth/login'))
        return new Response(JSON.stringify({ title: 'Forbidden', status: 403 }), {
          status: 403,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      return new Response(null, { status: 404 })
    })

    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.type(screen.getByLabelText(/e-mail/i), 'pessoa@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByText(/ainda não foi verificada/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /verificação de e-mail/i })).toBeInTheDocument()
  })

  it('shows generic success on register 202 without revealing account existence', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } })
      if (url.endsWith('/auth/register')) return new Response(null, { status: 202 })
      return new Response(null, { status: 404 })
    })

    renderAt('/cadastro')
    await screen.findByRole('heading', { name: /criar conta/i, level: 1 })
    await user.type(screen.getByLabelText(/^nome$/i), 'Professor Teste')
    await user.type(screen.getByLabelText(/razão social/i), 'Escola Teste')
    await user.type(screen.getByLabelText(/^cnpj$/i), '12345678000195')
    await user.type(screen.getByLabelText(/^e-mail$/i), 'pessoa@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.type(screen.getByLabelText(/confirmar senha/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /criar conta/i }))

    expect(await screen.findByText(/solicitação recebida/i)).toBeInTheDocument()
    expect(screen.getByText(/se o endereço informado puder receber o cadastro/i)).toBeInTheDocument()
  })

  it('validates password rules on register before sending request', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } }))
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/cadastro')
    await screen.findByRole('heading', { name: /criar conta/i, level: 1 })
    await user.type(screen.getByLabelText(/^nome$/i), 'Professor Teste')
    await user.type(screen.getByLabelText(/razão social/i), 'Escola Teste')
    await user.type(screen.getByLabelText(/^cnpj$/i), '12345678000195')
    await user.type(screen.getByLabelText(/^e-mail$/i), 'pessoa@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'curta')
    await user.type(screen.getByLabelText(/confirmar senha/i), 'curta')
    await user.click(screen.getByRole('button', { name: /criar conta/i }))

    expect(
      await screen.findByText(/a senha deve ter 8 a 72 bytes em utf-8/i),
    ).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/auth/register'))).toBe(false)
  })
})

describe('Login redirect', () => {
  const AUTH_USER = {
    id: '019b9f2d-0000-7000-8000-000000000001',
    email: 'professor@exemplo.test',
    emailVerificado: true,
    termosAceitos: true,
  }

  it('preserves the originally requested protected route and returns after login', async () => {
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

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/faça login para continuar/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/e-mail/i), 'professor@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(
      await screen.findByRole('heading', { name: /perfil do professor/i, level: 1 }),
    ).toBeInTheDocument()
  })

  it('falls back to /app when login succeeds without an original route', async () => {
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

    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.type(screen.getByLabelText(/e-mail/i), 'professor@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(
      await screen.findByRole('heading', { name: /visão geral/i, level: 1 }),
    ).toBeInTheDocument()
  })

  it('uses /app fallback when preserved destination is invalid', async () => {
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

    const router = createMemoryRouter(routes, {
      initialEntries: [{ pathname: '/login', state: { from: { pathname: '//evil.test' }, reason: 'auth-required' } }],
    })
    render(<App router={router} />)

    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.type(screen.getByLabelText(/e-mail/i), 'professor@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(
      await screen.findByRole('heading', { name: /visão geral/i, level: 1 }),
    ).toBeInTheDocument()
  })
})
