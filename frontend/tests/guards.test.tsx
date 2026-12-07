import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'

function mockMe(status: number, body?: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string | URL | Request) => {
      const urlStr = String(url)
      if (urlStr.includes('/auth/me')) {
        if (status === 401 && !body) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }),
              { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
            ),
          )
        }
        return Promise.resolve(
          new Response(body ? JSON.stringify(body) : null, {
            status,
            headers: body ? { 'Content-Type': 'application/json' } : undefined,
          }),
        )
      }
      return Promise.resolve(new Response(null, { status: 404 }))
    }),
  )
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<App router={router} />)
}

const AUTH_USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

const PENDING_USER = { ...AUTH_USER, termosAceitos: false }

describe('Route guards', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('redirects anonymous user from /app to login', async () => {
    mockMe(401)
    renderAt('/app')
    expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/entre na sua conta para continuar/i)).toBeInTheDocument()
  })

  it('redirects authenticated user away from /login to /app', async () => {
    mockMe(200, AUTH_USER)
    renderAt('/login')
    expect(
      await screen.findByRole('heading', { name: /início/i, level: 1 }),
    ).toBeInTheDocument()
  })

  it('redirects authenticated pending-acceptance user from /app to aceite legal', async () => {
    mockMe(200, PENDING_USER)
    renderAt('/app')
    expect(
      await screen.findByRole('heading', { name: /termos e privacidade/i, level: 1 }),
    ).toBeInTheDocument()
  })

  it('allows authenticated pending-acceptance user to access /app/conta', async () => {
    mockMe(200, PENDING_USER)
    renderAt('/app/conta')
    expect(await screen.findByRole('heading', { name: /configurações/i, level: 1 })).toBeInTheDocument()
  })

  it('allows authenticated user with accepted terms to access protected route', async () => {
    mockMe(200, AUTH_USER)
    renderAt('/app/perfil')
    expect(
      await screen.findByRole('heading', { name: /perfil do professor/i, level: 1 }),
    ).toBeInTheDocument()
  })
})
