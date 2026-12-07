import { cleanup, render, screen, waitFor } from '@testing-library/react'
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
    expect(await screen.findByRole('heading', { name: /termos e privacidade/i, level: 1 })).toBeInTheDocument()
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
    expect(await screen.findByRole('heading', { name: /termos e privacidade/i, level: 1 })).toBeInTheDocument()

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
    expect(await screen.findByRole('heading', { name: /termos e privacidade/i, level: 1 })).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /aceitar e continuar/i }))

    expect(await screen.findByText(/documentos foram atualizados/i)).toBeInTheDocument()
  })
  it('permite jornada completa de recusa do aceite até encerramento com 204', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/auth/me')) {
        return Promise.resolve(new Response(JSON.stringify(PENDING_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }))
      }
      if (url.includes('/account/encerramento') && init?.method === 'POST') {
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      return Promise.resolve(new Response(null, { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /termos e privacidade/i, level: 1 })).toBeInTheDocument()

    // Click "Não aceito: ver opções da conta"
    await user.click(screen.getByRole('link', { name: /não aceito/i }))

    // Should navigate to /app/conta
    expect(await screen.findByRole('heading', { name: /encerramento de conta/i })).toBeInTheDocument()

    // Closure flow should be available with password and confirmation
    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    const button = screen.getByRole('button', { name: /encerrar conta/i })
    expect(button).not.toBeDisabled()

    // Submit the closure form
    await user.click(button)

    // Verify POST to encerramento with correct payload
    await waitFor(() => {
      const encerramentoCall = fetchMock.mock.calls.find(([input, init]) => String(input).includes('/account/encerramento') && (init as RequestInit)?.method === 'POST')
      expect(encerramentoCall).toBeDefined()
      const body = JSON.parse(String((encerramentoCall![1] as RequestInit).body))
      expect(body).toEqual({ senha: 'SenhaCorreta1', confirmar: true })
    })

    // No additional logout call
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/auth/logout'))).toBe(false)

    // P46/F12: confirma??o final antes de limpar sess?o/navegar
    expect(await screen.findByText(/sua conta foi encerrada/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /ir para a tela inicial/i }))

    // Should exit authenticated area (redirect to /login)
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /encerramento de conta/i })).not.toBeInTheDocument()
    })
  })

  it('não executa POST de encerramento ao cancelar na jornada de recusa', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void init
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/auth/me')) {
        return Promise.resolve(new Response(JSON.stringify(PENDING_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      }
      return Promise.resolve(new Response(null, { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /termos e privacidade/i, level: 1 })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /não aceito/i }))
    expect(await screen.findByRole('heading', { name: /encerramento de conta/i })).toBeInTheDocument()

    // Type password but don't confirm
    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    // Button should be disabled (no confirmation)
    expect(screen.getByRole('button', { name: /encerrar conta/i })).toBeDisabled()

    // No POST to encerramento should have been made
    expect(fetchMock.mock.calls.some(([input, init]) => String(input).includes('/account/encerramento') && ((init as RequestInit | undefined)?.method === 'POST'))).toBe(false)
  })

})
