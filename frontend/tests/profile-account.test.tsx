import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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

const PROFILE = {
  id: '019b9f2d-0000-7000-8000-000000000099',
  nome: 'Maria Silva',
  razaoSocial: 'Maria Silva Aulas ME',
  cnpj: '12345678000195',
  emailContato: 'contato@exemplo.test',
  telefoneContato: '11999990000',
  instagramUrl: 'https://instagram.com/exemplo',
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
  vi.useRealTimers()
})

describe('Profile and account pages', () => {
  it('loads professor profile and saves editable fields via PATCH', async () => {
    const user = userEvent.setup()
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify(PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.endsWith('/professor') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body))
        return new Response(JSON.stringify({ ...PROFILE, ...body }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    expect(await screen.findByDisplayValue('Maria Silva')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Maria Silva Aulas ME')).toBeInTheDocument()
    expect(screen.getByText('12345678000195')).toBeInTheDocument()
    expect(screen.getByText(/canais públicos são atualizados pela publicação/i)).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/^nome$/i))
    await user.type(screen.getByLabelText(/^nome$/i), 'Maria Souza')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    expect(await screen.findByText(/dados cadastrais atualizados/i)).toBeInTheDocument()
  })

  it('sends only changed fields in PATCH and preserves omitted fields', async () => {
    const user = userEvent.setup()
    const patchBodies: unknown[] = []
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify(PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.endsWith('/professor') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body))
        patchBodies.push(body)
        return new Response(JSON.stringify({ ...PROFILE, ...body }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    await screen.findByDisplayValue('Maria Silva')
    await user.clear(screen.getByLabelText(/razão social/i))
    await user.type(screen.getByLabelText(/razão social/i), 'Nova Razão ME')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    expect(await screen.findByText(/dados cadastrais atualizados/i)).toBeInTheDocument()
    expect(patchBodies).toHaveLength(1)
    expect(patchBodies[0]).toEqual({ razaoSocial: 'Nova Razão ME' })
  })

  it('shows validation error and does not send empty profile patch', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      void init
      if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url.endsWith('/professor')) return Promise.resolve(new Response(JSON.stringify(PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      return Promise.resolve(new Response(null, { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/app/perfil')
    await screen.findByDisplayValue('Maria Silva')
    await user.clear(screen.getByLabelText(/^nome$/i))
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    expect(await screen.findByText(/informe o nome/i)).toBeInTheDocument()
    expect(
      fetchMock.mock.calls.some(
        ([input, init]) => String(input).endsWith('/professor') && (init as RequestInit | undefined)?.method === 'PATCH',
      ),
    ).toBe(false)
  })

  it('exports account after password confirmation and handles export error', async () => {
    const user = userEvent.setup()
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    let exportShouldFail = true
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/exportacao')) {
        if (exportShouldFail) {
          exportShouldFail = false
          return new Response(JSON.stringify({ title: 'Unauthorized', status: 401 }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } })
        }
        return new Response('tipoRegistro,id\nPROFESSOR_CONTA,1', {
          status: 200,
          headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="compasso-exportacao-conta-20261123.csv"' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaErrada1')
    await user.click(screen.getByRole('button', { name: /exportar dados/i }))
    expect(await screen.findByText(/senha inválida ou sessão expirada/i)).toBeInTheDocument()

    await user.clear(screen.getAllByLabelText(/senha atual/i)[0]!)
    await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('button', { name: /exportar dados/i }))
    expect(await screen.findByText(/exportação concluída/i)).toBeInTheDocument()
    expect(createObjectURL).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalled()
  })

  it('does not clear session on profile 401 without UNAUTHORIZED code', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor')) {
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'INVALID_CREDENTIALS' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    expect(await screen.findByText(/não foi possível carregar o perfil/i)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /entrar/i, level: 1 })).not.toBeInTheDocument()
  })
  it('shows closure flow and requires password and confirmation', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    const button = screen.getByRole('button', { name: /encerrar conta/i })
    expect(button).toBeDisabled()

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    expect(button).toBeDisabled()

    await user.click(screen.getByRole('checkbox'))
    expect(button).not.toBeDisabled()
  })

  it('cancels closure flow without calling API', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      void init
      if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      return Promise.resolve(new Response(null, { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    // Cancel by clearing confirmation
    await user.click(screen.getByRole('checkbox'))
    // Should not have called encerramento
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/account/encerramento'))).toBe(false)
  })

  it('handles 401 on closure', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/encerramento')) {
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401 }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaErrada1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))
    expect(await screen.findByText(/senha inválida ou sessão expirada/i)).toBeInTheDocument()
  })

  it('handles 409 on closure', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/encerramento')) {
        return new Response(JSON.stringify({ title: 'Conflict', status: 409, detail: 'Conta já encerrada.' }), { status: 409, headers: { 'Content-Type': 'application/problem+json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))
    expect(await screen.findByText(/conta já encerrada/i)).toBeInTheDocument()
  })

  it('handles 429 on closure with rate limit message', async () => {
    const user = userEvent.setup()
    mockFetch((url, init) => {
      void init
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/encerramento')) {
        return new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }), { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '30' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))
    expect(await screen.findByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
  })

  it('shows inconclusive state on network error during closure', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      return Promise.reject(new TypeError('Failed to fetch')) as unknown as Response
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))
    expect(await screen.findByText(/resultado não confirmado/i)).toBeInTheDocument()
  })

  it('encerra conta com 204, limpa sessão e redireciona', async () => {
    const user = userEvent.setup()
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/encerramento') && init?.method === 'POST') {
        return new Response(null, { status: 204 })
      }
      return new Response(null, { status: 404 })
    })

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url.includes('/account/encerramento') && init?.method === 'POST') {
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      return Promise.resolve(new Response(null, { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

    // Verify POST to encerramento with correct payload
    await waitFor(() => {
      const encerramentoCall = fetchMock.mock.calls.find(([input, init]) => String(input).includes('/account/encerramento') && (init as RequestInit)?.method === 'POST')
      expect(encerramentoCall).toBeDefined()
      const body = JSON.parse(String((encerramentoCall![1] as RequestInit).body))
      expect(body).toEqual({ senha: 'SenhaCorreta1', confirmar: true })
    })

    // No additional logout call
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/auth/logout'))).toBe(false)

    // Redirect to / (root redirects to /login) after successful closure.
    // The redirect to login proves clearSession() was called (RequireAuth redirects
    // to /login when session status becomes 'anonymous' after clearSession).
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /encerramento de conta/i })).not.toBeInTheDocument()
    })
    // Verify login page is shown (proves session was cleared and redirect happened)
    expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
  })

  it('trata HTTP 5xx como resultado inconclusivo sem limpar sessão', async () => {
    const user = userEvent.setup()
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/encerramento') && init?.method === 'POST') {
        return new Response(JSON.stringify({ title: 'Internal Server Error', status: 500 }), { status: 500, headers: { 'Content-Type': 'application/problem+json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

    expect(await screen.findByText(/resultado não confirmado/i)).toBeInTheDocument()
    // Form should be hidden (inconclusive state)
    expect(screen.queryByRole('button', { name: /encerrar conta/i })).not.toBeInTheDocument()
  })

  it('bloqueia submissão após 429 com Retry-After e libera após o período', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let callCount = 0
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url.includes('/account/encerramento') && init?.method === 'POST') {
        callCount++
        if (callCount === 1) {
          return Promise.resolve(new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }), { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '2' } }))
        }
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      return Promise.resolve(new Response(null, { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

    expect(await screen.findByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    // Button should show blocked state
    expect(screen.getByRole('button', { name: /aguarde para tentar novamente/i })).toBeDisabled()

    // Before period ends, still blocked
    vi.advanceTimersByTime(1000)
    expect(screen.getByRole('button', { name: /aguarde para tentar novamente/i })).toBeDisabled()

    // Attempt to click during cooldown (button is disabled, no submission occurs)
    const disabledButton = screen.getByRole('button', { name: /aguarde para tentar novamente/i })
    fireEvent.click(disabledButton)

    // No second call should have been made
    const callsBefore = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
    expect(callsBefore).toHaveLength(1)

    // Advance remaining time to release block
    vi.advanceTimersByTime(1000)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /encerrar conta/i })).not.toBeDisabled()
    })

    // New submission should produce another call
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))
    await waitFor(() => {
      const callsAfter = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
      expect(callsAfter).toHaveLength(2)
    })

    vi.useRealTimers()
  })

  it('limpa timer no unmount durante cooldown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

    // Spy on setTimeout to capture the cooldown timer ID
    const setTimeoutCalls: Array<{ delay: number; id: ReturnType<typeof setTimeout> }> = []
    const realSetTimeout = globalThis.setTimeout
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation((...args: Parameters<typeof setTimeout>) => {
      const id = realSetTimeout(...args)
      const delay = typeof args[1] === 'number' ? args[1] : 0
      setTimeoutCalls.push({ delay, id })
      return id
    })

    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')

    try {
      const fetchMock2 = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString()
        if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
        if (url.includes('/account/encerramento') && init?.method === 'POST') {
          return Promise.resolve(new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }), { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '5' } }))
        }
        return Promise.resolve(new Response(null, { status: 404 }))
      })
      vi.stubGlobal('fetch', fetchMock2)

      const { unmount } = renderAt('/app/conta')
      await screen.findByRole('heading', { name: /encerramento de conta/i })

      await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
      await user.click(screen.getByRole('checkbox'))
      await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /aguarde para tentar novamente/i })).toBeDisabled()
      })

      // Identify the cooldown timer: the setTimeout call with delay = 5000 (Retry-After: 5 * 1000)
      const cooldownTimer = setTimeoutCalls.find((c) => c.delay === 5000)
      expect(cooldownTimer).toBeDefined()
      const cooldownTimerId = cooldownTimer!.id

      unmount()

      // Verify clearTimeout was called with the specific cooldown timer ID
      expect(clearTimeoutSpy).toHaveBeenCalledWith(cooldownTimerId)

      // Advance timers after unmount - should not throw
      vi.advanceTimersByTime(5000)
      // No crash = success
    } finally {
      setTimeoutSpy.mockRestore()
      clearTimeoutSpy.mockRestore()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })

  it('429 sem Retry-After não gera bloqueio arbitrário', async () => {
    const user = userEvent.setup()
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/encerramento') && init?.method === 'POST') {
        return new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }), { status: 429, headers: { 'Content-Type': 'application/problem+json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

    expect(await screen.findByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    // Button should still be enabled (no arbitrary block, no Retry-After)
    expect(screen.getByRole('button', { name: /encerrar conta/i })).not.toBeDisabled()
  })

  it('bloqueia exportação após 429 com Retry-After e libera após o período', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let callCount = 0
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url.includes('/account/exportacao') && init?.method === 'POST') {
        callCount++
        if (callCount === 1) {
          return Promise.resolve(new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }), { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '2' } }))
        }
        return Promise.resolve(new Response('tipoRegistro,id\nPROFESSOR_CONTA,1', { status: 200, headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="compasso-exportacao-conta-20261123.csv"' } }))
      }
      return Promise.resolve(new Response(null, { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('button', { name: /exportar dados/i }))

    expect(await screen.findByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /aguarde para tentar novamente/i })).toBeDisabled()

    // Attempt during cooldown
    const disabledButton = screen.getByRole('button', { name: /aguarde para tentar novamente/i })
    fireEvent.click(disabledButton)
    const callsBefore = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
    expect(callsBefore).toHaveLength(1)

    // Before period ends
    vi.advanceTimersByTime(1000)
    expect(screen.getByRole('button', { name: /aguarde para tentar novamente/i })).toBeDisabled()

    // Release
    vi.advanceTimersByTime(1000)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
    })

    // New submission produces second call
    await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('button', { name: /exportar dados/i }))
    await waitFor(() => {
      const callsAfter = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
      expect(callsAfter).toHaveLength(2)
    })

    vi.useRealTimers()
  })

  it('exportação 429 sem Retry-After não gera bloqueio arbitrário', async () => {
    const user = userEvent.setup()
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/exportacao') && init?.method === 'POST') {
        return new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }), { status: 429, headers: { 'Content-Type': 'application/problem+json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('button', { name: /exportar dados/i }))

    expect(await screen.findByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    // Button should still be enabled (no arbitrary block)
    expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
  })

  it('limpa timer de exportação no unmount durante cooldown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

    // Spy on setTimeout to capture the cooldown timer ID
    const setTimeoutCalls: Array<{ delay: number; id: ReturnType<typeof setTimeout> }> = []
    const realSetTimeout = globalThis.setTimeout
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation((...args: Parameters<typeof setTimeout>) => {
      const id = realSetTimeout(...args)
      const delay = typeof args[1] === 'number' ? args[1] : 0
      setTimeoutCalls.push({ delay, id })
      return id
    })

    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')

    try {
      const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString()
        if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
        if (url.includes('/account/exportacao') && init?.method === 'POST') {
          return Promise.resolve(new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }), { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '3' } }))
        }
        return Promise.resolve(new Response(null, { status: 404 }))
      })
      vi.stubGlobal('fetch', fetchMock)

      const { unmount } = renderAt('/app/conta')
      await screen.findByRole('heading', { name: /exportação de dados da conta/i })

      await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaCorreta1')
      await user.click(screen.getByRole('button', { name: /exportar dados/i }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /aguarde para tentar novamente/i })).toBeDisabled()
      })

      // Identify the cooldown timer: setTimeout call with delay = 3000 (Retry-After: 3 * 1000)
      const cooldownTimer = setTimeoutCalls.find((c) => c.delay === 3000)
      expect(cooldownTimer).toBeDefined()
      const cooldownTimerId = cooldownTimer!.id

      unmount()

      // Verify clearTimeout was called with the specific cooldown timer ID
      expect(clearTimeoutSpy).toHaveBeenCalledWith(cooldownTimerId)

      // Advance timers after unmount - should not throw
      vi.advanceTimersByTime(3000)
      // No crash = success
    } finally {
      setTimeoutSpy.mockRestore()
      clearTimeoutSpy.mockRestore()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })
  it('cenário A: exportação bloqueada não bloqueia encerramento', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    try {
      // Resposta HTTP 429 com Retry-After usada explicitamente por este cenário.
      const exportacao429Response = new Response(
        JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '5' },
        },
      )
      expect(exportacao429Response.status).toBe(429)
      expect(exportacao429Response.headers.get('Retry-After')).toBe('5')

      // Resposta HTTP 204 usada explicitamente pelo encerramento independente.
      const encerramento204Response = new Response(null, { status: 204 })
      expect(encerramento204Response.status).toBe(204)

      const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString()
        if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
        if (url.includes('/account/exportacao') && init?.method === 'POST') return Promise.resolve(exportacao429Response)
        if (url.includes('/account/encerramento') && init?.method === 'POST') return Promise.resolve(encerramento204Response)
        return Promise.resolve(new Response(null, { status: 404 }))
      })
      vi.stubGlobal('fetch', fetchMock)

      renderAt('/app/conta')
      await screen.findByRole('heading', { name: /encerramento de conta/i })

      // Somente a exportação recebe 429: o cliente interpreta o Retry-After e aplica o cooldown.
      await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaExport')
      await user.click(screen.getByRole('button', { name: /exportar dados/i }))

      await waitFor(() => {
        const exportCalls = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
        expect(exportCalls).toHaveLength(1)
      })
      expect(await screen.findByText(/tente novamente em 5 segundos/i)).toBeInTheDocument()
      const exportacaoCooldownButton = screen.getByRole('button', { name: /aguarde para tentar novamente/i })
      expect(exportacaoCooldownButton).toBeDisabled()

      // Tentativa de exportação durante o cooldown não gera nova requisição.
      fireEvent.click(exportacaoCooldownButton)
      const exportCallsDuringCooldown = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
      expect(exportCallsDuringCooldown).toHaveLength(1)

      // O encerramento continua disponível e independente do bloqueio da exportação.
      await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
      await user.click(screen.getByRole('checkbox'))
      expect(screen.getByRole('button', { name: /encerrar conta/i })).not.toBeDisabled()
      await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

      await waitFor(() => {
        const encerramentoCalls = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
        expect(encerramentoCalls).toHaveLength(1)
        const call = encerramentoCalls[0] as [unknown, RequestInit]
        expect(JSON.parse(String(call[1].body))).toEqual({ senha: 'SenhaCorreta1', confirmar: true })
      })
      // A resposta 204 do encerramento é processada: sessão limpa e redirect para /login.
      expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()

      const exportCallsAfterEncerramento = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
      expect(exportCallsAfterEncerramento).toHaveLength(1)
    } finally {
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })

  it('cenário B: encerramento bloqueado não bloqueia exportação', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    try {
      // Resposta HTTP 429 com Retry-After usada explicitamente por este cenário.
      const encerramento429Response = new Response(
        JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '5' },
        },
      )
      expect(encerramento429Response.status).toBe(429)
      expect(encerramento429Response.headers.get('Retry-After')).toBe('5')

      const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString()
        if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
        if (url.includes('/account/encerramento') && init?.method === 'POST') return Promise.resolve(encerramento429Response)
        if (url.includes('/account/exportacao') && init?.method === 'POST') {
          return Promise.resolve(new Response('tipoRegistro,id\nPROFESSOR_CONTA,1', { status: 200, headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="compasso-exportacao-conta-20261123.csv"' } }))
        }
        return Promise.resolve(new Response(null, { status: 404 }))
      })
      vi.stubGlobal('fetch', fetchMock)

      renderAt('/app/conta')
      await screen.findByRole('heading', { name: /encerramento de conta/i })

      // Somente o encerramento recebe 429: o cliente interpreta o Retry-After e aplica o cooldown.
      await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
      await user.click(screen.getByRole('checkbox'))
      await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

      await waitFor(() => {
        const encerramentoCalls = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
        expect(encerramentoCalls).toHaveLength(1)
      })
      expect(await screen.findByText(/tente novamente em 5 segundos/i)).toBeInTheDocument()
      const encerramentoCooldownButton = screen.getByRole('button', { name: /aguarde para tentar novamente/i })
      expect(encerramentoCooldownButton).toBeDisabled()

      // Tentativa de encerramento durante o cooldown não gera nova requisição.
      fireEvent.click(encerramentoCooldownButton)
      const encerramentoCallsDuringCooldown = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
      expect(encerramentoCallsDuringCooldown).toHaveLength(1)

      // A exportação continua disponível e executável apesar do bloqueio do encerramento.
      await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaCorreta1')
      expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
      await user.click(screen.getByRole('button', { name: /exportar dados/i }))

      await waitFor(() => {
        const exportCalls = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
        expect(exportCalls).toHaveLength(1)
      })
      // O CSV é processado até o download: Blob com tipo MIME e conteúdo válidos.
      expect(createObjectURL).toHaveBeenCalledTimes(1)
      const blobArg = (createObjectURL.mock.calls[0] as unknown[])[0] as Blob
      expect(blobArg.size).toBeGreaterThan(0)
      expect(blobArg.type).toContain('text/csv')
      expect(await blobArg.text()).toContain('PROFESSOR_CONTA,1')
      expect(revokeObjectURL).toHaveBeenCalledTimes(1)
      expect(await screen.findByText(/exportação concluída/i)).toBeInTheDocument()
    } finally {
      createObjectURL.mockRestore()
      revokeObjectURL.mockRestore()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })

})
