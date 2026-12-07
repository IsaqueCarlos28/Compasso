import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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

function expectCooldownCompartilhado() {
  const botoes = screen.getAllByRole('button', { name: /aguarde para tentar novamente/i })
  expect(botoes).toHaveLength(2)
  botoes.forEach((botao) => expect(botao).toBeDisabled())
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
    expect(screen.getByRole('link', { name: /página pública/i })).toBeInTheDocument()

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
          return new Response(JSON.stringify({ title: 'Forbidden', status: 403, code: 'FORBIDDEN', detail: 'Senha inválida.' }), { status: 403, headers: { 'Content-Type': 'application/problem+json' } })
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
    expect(await screen.findByText(/senha inválida/i)).toBeInTheDocument()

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

  it('handles 403 on closure for invalid password', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/encerramento')) {
        return new Response(JSON.stringify({ title: 'Forbidden', status: 403, code: 'FORBIDDEN', detail: 'Senha inválida.' }), { status: 403, headers: { 'Content-Type': 'application/problem+json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaErrada1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))
    expect(await screen.findByText(/senha inválida/i)).toBeInTheDocument()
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
    expect(screen.queryByRole('button', { name: /aguarde para tentar novamente/i })).not.toBeInTheDocument()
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

    it('encerra conta com 204, mostra confirma??o final e s? limpa sess?o ao confirmar sa?da', async () => {
    const user = userEvent.setup()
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

    // P46/F12: confirma??o final vis?vel; sess?o N?O ? limpa/navega??o N?O ocorre automaticamente.
    expect(await screen.findByText(/sua conta foi encerrada/i)).toBeInTheDocument()
    expect(screen.getByText(/dados pessoais foram anonimizados/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ir para a tela inicial/i })).toBeInTheDocument()
    // Ainda na tela de conta (sess?o ainda n?o limpa)
    expect(screen.getByRole('heading', { name: /encerramento de conta/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /entrar/i, level: 1 })).not.toBeInTheDocument()

    // S? ao confirmar sa?da: limpa sess?o e redireciona
    await user.click(screen.getByRole('button', { name: /ir para a tela inicial/i }))
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /encerramento de conta/i })).not.toBeInTheDocument()
    })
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
    expect(screen.queryByRole('button', { name: /aguarde para tentar novamente/i })).not.toBeInTheDocument()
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
    // Um 429 de reautenticação sensível bloqueia exportação e encerramento juntos.
    expectCooldownCompartilhado()

    // Before period ends, still blocked
    act(() => vi.advanceTimersByTime(1000))
    expectCooldownCompartilhado()

    // Attempt to click both controls during cooldown (disabled, no submission occurs)
    screen.getAllByRole('button', { name: /aguarde para tentar novamente/i }).forEach((botao) => fireEvent.click(botao))

    // No second call should have been made
    const callsBefore = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
    expect(callsBefore).toHaveLength(1)

    // Advance remaining time to release block
    act(() => vi.advanceTimersByTime(1000))
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /aguarde para tentar novamente/i })).not.toBeInTheDocument()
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

    // Spy on setInterval to capture the cooldown countdown timer ID
    const setIntervalCalls: Array<{ delay: number; id: ReturnType<typeof setInterval> }> = []
    const realSetInterval = globalThis.setInterval
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval').mockImplementation((...args: Parameters<typeof setInterval>) => {
      const id = realSetInterval(...args)
      const delay = typeof args[1] === 'number' ? args[1] : 0
      setIntervalCalls.push({ delay, id })
      return id
    })

    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')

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
        expectCooldownCompartilhado()
      })

      // O contador usa um único intervalo de 1s governado pelo prazo absoluto.
      const cooldownTimer = setIntervalCalls.find((c) => c.delay === 1000)
      expect(cooldownTimer).toBeDefined()
      const cooldownTimerId = cooldownTimer!.id

      unmount()

      // Verify clearInterval was called with the specific cooldown timer ID
      expect(clearIntervalSpy).toHaveBeenCalledWith(cooldownTimerId)

      // Advance timers after unmount - should not throw
      act(() => vi.advanceTimersByTime(5000))
      // No crash = success
    } finally {
      setIntervalSpy.mockRestore()
      clearIntervalSpy.mockRestore()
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
    expectCooldownCompartilhado()

    // Attempt during cooldown on both controls
    screen.getAllByRole('button', { name: /aguarde para tentar novamente/i }).forEach((botao) => fireEvent.click(botao))
    const callsBefore = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
    expect(callsBefore).toHaveLength(1)
    const callsEncerramento = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
    expect(callsEncerramento).toHaveLength(0)

    // Before period ends
    act(() => vi.advanceTimersByTime(1000))
    expectCooldownCompartilhado()

    // Release
    act(() => vi.advanceTimersByTime(1000))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
      expect(screen.queryByRole('button', { name: /aguarde para tentar novamente/i })).not.toBeInTheDocument()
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

    // Spy on setInterval to capture the cooldown countdown timer ID
    const setIntervalCalls: Array<{ delay: number; id: ReturnType<typeof setInterval> }> = []
    const realSetInterval = globalThis.setInterval
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval').mockImplementation((...args: Parameters<typeof setInterval>) => {
      const id = realSetInterval(...args)
      const delay = typeof args[1] === 'number' ? args[1] : 0
      setIntervalCalls.push({ delay, id })
      return id
    })

    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')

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
        expectCooldownCompartilhado()
      })

      // O contador usa um único intervalo de 1s governado pelo prazo absoluto.
      const cooldownTimer = setIntervalCalls.find((c) => c.delay === 1000)
      expect(cooldownTimer).toBeDefined()
      const cooldownTimerId = cooldownTimer!.id

      unmount()

      // Verify clearInterval was called with the specific cooldown timer ID
      expect(clearIntervalSpy).toHaveBeenCalledWith(cooldownTimerId)

      // Advance timers after unmount - should not throw
      act(() => vi.advanceTimersByTime(3000))
      // No crash = success
    } finally {
      setIntervalSpy.mockRestore()
      clearIntervalSpy.mockRestore()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })
  it('cenário A: 429 na exportação bloqueia exportação e encerramento até expirar', async () => {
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

      // Resposta 204 usada apenas na jornada válida posterior à liberação.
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

      // Somente a exportação recebe 429; o limitador é compartilhado com o encerramento.
      await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaExport')
      await user.click(screen.getByRole('button', { name: /exportar dados/i }))

      await waitFor(() => {
        const exportCalls = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
        expect(exportCalls).toHaveLength(1)
      })
      expect(await screen.findByText(/tente novamente em 5 segundos/i)).toBeInTheDocument()
      // Ambos os controles entram em cooldown, independentemente da operação de origem.
      expectCooldownCompartilhado()

      // Tentativas em ambos os controles durante o bloqueio não geram novas requisições.
      screen.getAllByRole('button', { name: /aguarde para tentar novamente/i }).forEach((botao) => fireEvent.click(botao))
      expect(fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')).toHaveLength(1)
      expect(fetchMock.mock.calls.some(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')).toBe(false)

      // Prepara o encerramento durante o bloqueio, mas não o submete.
      await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
      await user.click(screen.getByRole('checkbox'))
      expectCooldownCompartilhado()

      // Após o Retry-After, ambos os controles voltam a ficar disponíveis.
      act(() => vi.advanceTimersByTime(5000))
      await waitFor(() => {
        expect(screen.queryByRole('button', { name: /aguarde para tentar novamente/i })).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
        expect(screen.getByRole('button', { name: /encerrar conta/i })).not.toBeDisabled()
      })

      // Jornada v?lida apenas ap?s a libera??o: encerramento com 204 e payload correto.
      await user.click(screen.getByRole('button', { name: /encerrar conta/i }))
      await waitFor(() => {
        const encerramentoCalls = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
        expect(encerramentoCalls).toHaveLength(1)
        expect(JSON.parse(String((encerramentoCalls[0]![1] as RequestInit).body))).toEqual({ senha: 'SenhaCorreta1', confirmar: true })
      })
      // Confirma??o final antes de limpar sess?o (P46/F12)
      expect(await screen.findByText(/sua conta foi encerrada/i)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /ir para a tela inicial/i }))
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
      })
    } finally {
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })

  it('cenário B: 429 no encerramento bloqueia encerramento e exportação até expirar', async () => {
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

      // Somente o encerramento recebe 429; o limitador é compartilhado com a exportação.
      await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
      await user.click(screen.getByRole('checkbox'))
      await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

      await waitFor(() => {
        const encerramentoCalls = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')
        expect(encerramentoCalls).toHaveLength(1)
      })
      expect(await screen.findByText(/tente novamente em 5 segundos/i)).toBeInTheDocument()
      expectCooldownCompartilhado()

      // Tentativas em ambos os controles durante o bloqueio não geram novas requisições.
      screen.getAllByRole('button', { name: /aguarde para tentar novamente/i }).forEach((botao) => fireEvent.click(botao))
      expect(fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/encerramento') && (i as RequestInit)?.method === 'POST')).toHaveLength(1)
      expect(fetchMock.mock.calls.some(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')).toBe(false)

      // Prepara a exportação durante o bloqueio, mas não a submete.
      await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaExport')
      expectCooldownCompartilhado()

      // Após o Retry-After, ambos os controles voltam a ficar disponíveis.
      act(() => vi.advanceTimersByTime(5000))
      await waitFor(() => {
        expect(screen.queryByRole('button', { name: /aguarde para tentar novamente/i })).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: /encerrar conta/i })).not.toBeDisabled()
        expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
      })

      // Jornada válida apenas após a liberação: exportação com CSV, Blob e revogação.
      await user.click(screen.getByRole('button', { name: /exportar dados/i }))
      await waitFor(() => {
        const exportCalls = fetchMock.mock.calls.filter(([u, i]) => String(u).includes('/account/exportacao') && (i as RequestInit)?.method === 'POST')
        expect(exportCalls).toHaveLength(1)
      })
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

  it('preserva o maior prazo quando um 429 válido posterior traz Retry-After menor', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

    const setIntervalCalls: Array<{ delay: number; id: ReturnType<typeof setInterval> }> = []
    const realSetInterval = globalThis.setInterval
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval').mockImplementation((...args: Parameters<typeof setInterval>) => {
      const id = realSetInterval(...args)
      setIntervalCalls.push({ delay: typeof args[1] === 'number' ? args[1] : 0, id })
      return id
    })
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')

    try {
      let resolveExport!: (response: Response) => void
      let resolveEncerramento!: (response: Response) => void
      const exportPromise = new Promise<Response>((resolve) => { resolveExport = resolve })
      const encerramentoPromise = new Promise<Response>((resolve) => { resolveEncerramento = resolve })

      const resposta429 = (retryAfter: string) => new Response(
        JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' }),
        { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': retryAfter } },
      )

      mockFetch((url, init) => {
        if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
        if (url.includes('/account/exportacao') && init?.method === 'POST') return exportPromise
        if (url.includes('/account/encerramento') && init?.method === 'POST') return encerramentoPromise
        return new Response(null, { status: 404 })
      })

      renderAt('/app/conta')
      await screen.findByRole('heading', { name: /encerramento de conta/i })

      // Duas operações são iniciadas antes de qualquer resposta 429 chegar.
      await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaExport')
      await user.click(screen.getByRole('button', { name: /exportar dados/i }))
      await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
      await user.click(screen.getByRole('checkbox'))
      await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

      // Primeiro 429 inicia o cooldown compartilhado com Retry-After 5.
      resolveExport(resposta429('5'))
      expect(await screen.findByText(/tente novamente em 5 segundos/i)).toBeInTheDocument()
      expectCooldownCompartilhado()
      const primeiroTimer = setIntervalCalls.find((chamada) => chamada.delay === 1000)
      expect(primeiroTimer).toBeDefined()
      const intervalosAposPrimeiro429 = setIntervalCalls.filter((chamada) => chamada.delay === 1000).length

      // Segundo 429 (requisição já em voo) traz prazo menor: não reduz o bloqueio vigente.
      resolveEncerramento(resposta429('3'))
      expect(await screen.findByText(/tente novamente em 5 segundos/i)).toBeInTheDocument()
      expectCooldownCompartilhado()
      expect(clearIntervalSpy).not.toHaveBeenCalledWith(primeiroTimer!.id)
      expect(setIntervalCalls.filter((chamada) => chamada.delay === 1000)).toHaveLength(intervalosAposPrimeiro429)

      // A liberação continua governada pelo timer de 5 segundos.
      act(() => vi.advanceTimersByTime(2000))
      expectCooldownCompartilhado()
      act(() => vi.advanceTimersByTime(3000))
      await waitFor(() => {
        expect(screen.queryByRole('button', { name: /aguarde para tentar novamente/i })).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
        expect(screen.getByRole('button', { name: /encerrar conta/i })).not.toBeDisabled()
      })
    } finally {
      setIntervalSpy.mockRestore()
      clearIntervalSpy.mockRestore()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })

  it('429 com código diferente não ativa o cooldown compartilhado', async () => {
    const user = userEvent.setup()
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.includes('/account/exportacao') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'ACCOUNT_LOCKED' }),
          { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '10' } },
        )
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    await screen.findByRole('heading', { name: /encerramento de conta/i })

    await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('button', { name: /exportar dados/i }))

    // O erro 429 é exibido, mas não é o bloqueio de reautenticação sensível.
    expect(await screen.findByText(/tente novamente em 10 segundos/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /aguarde para tentar novamente/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()

    // O encerramento também permanece disponível: nenhum cooldown compartilhado foi ativado.
    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    expect(screen.getByRole('button', { name: /encerrar conta/i })).not.toBeDisabled()
  })

})
