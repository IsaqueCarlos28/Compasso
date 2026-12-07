import { StrictMode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, createMemoryRouter, useSearchParams } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'
import { VerifyEmailPage } from '../src/pages/auth/VerifyEmailPage'
import { PrivacyPolicyPage } from '../src/pages/legal/PrivacyPolicyPage'
import { AccountPage } from '../src/pages/account/AccountPage'
import { SessionProvider } from '../src/app/providers/SessionProvider'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<App router={router} />)
}

function mockFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    return Promise.resolve(handler(url, init))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const AUTH_USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('UI-R1-01: semântica de títulos em autenticação', () => {
  it('Login tem h1 principal', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/login')
    expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
  })

  it('Cadastro tem h1 principal', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/cadastro')
    expect(await screen.findByRole('heading', { name: /criar conta/i, level: 1 })).toBeInTheDocument()
  })

  it('Recuperação de senha tem h1 principal', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/recuperar-senha')
    expect(await screen.findByRole('heading', { name: /recuperar senha/i, level: 1 })).toBeInTheDocument()
  })

  it('Redefinição de senha tem h1 principal', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/redefinir-senha')
    expect(await screen.findByRole('heading', { name: /redefinir senha/i, level: 1 })).toBeInTheDocument()
  })

  it('Verificação de e-mail com token tem h1 principal', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      if (url.includes('/auth/verify-email')) return new Response(null, { status: 204 })
      return new Response(null, { status: 404 })
    })
    renderAt('/verificar-email?token=abc')
    expect(await screen.findByRole('heading', { name: /verificar e-mail/i, level: 1 })).toBeInTheDocument()
  })

  it('Verificação de e-mail sem token tem h1 principal', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/verificar-email')
    expect(await screen.findByRole('heading', { name: /verificar e-mail/i, level: 1 })).toBeInTheDocument()
  })
})

describe('UI-R1-02: skip links em layouts Auth e Public', () => {
  it('AuthLayout tem skip link para conteúdo principal', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    const skip = screen.getByRole('link', { name: /pular para o conteúdo/i })
    expect(skip).toHaveAttribute('href', '#conteudo-principal')
    const main = document.getElementById('conteudo-principal')
    expect(main).not.toBeNull()
    expect(main?.tagName.toLowerCase()).toBe('main')
  })

  it('PublicLayout tem skip link para conteúdo principal', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/termos')
    await screen.findByRole('heading', { name: /termos de uso/i })
    const skip = screen.getByRole('link', { name: /pular para o conteúdo/i })
    expect(skip).toHaveAttribute('href', '#conteudo-principal')
    const main = document.getElementById('conteudo-principal')
    expect(main).not.toBeNull()
    expect(main?.tagName.toLowerCase()).toBe('main')
  })
})

describe('UI-R1-03: validação local do Login', () => {
  it('não envia com ambos campos vazios e mostra erros associados', async () => {
    const user = userEvent.setup()
    const fetchMock = mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })

    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByText('Informe o e-mail.')).toBeInTheDocument()
    expect(screen.getByText('Informe a senha.')).toBeInTheDocument()
    const emailInput = screen.getByLabelText(/e-mail/i)
    const senhaInput = screen.getByLabelText(/^senha$/i)
    expect(emailInput).toHaveAttribute('aria-invalid', 'true')
    expect(senhaInput).toHaveAttribute('aria-invalid', 'true')
    expect(emailInput.getAttribute('aria-describedby')).toBeTruthy()
    expect(senhaInput.getAttribute('aria-describedby')).toBeTruthy()
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/auth/login'))).toBe(false)
  })

  it('não envia com e-mail vazio', async () => {
    const user = userEvent.setup()
    const fetchMock = mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))
    expect(await screen.findByText('Informe o e-mail.')).toBeInTheDocument()
    expect(screen.queryByText('Informe a senha.')).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/auth/login'))).toBe(false)
  })

  it('não envia com senha vazia', async () => {
    const user = userEvent.setup()
    const fetchMock = mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.type(screen.getByLabelText(/e-mail/i), 'professor@exemplo.test')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))
    expect(await screen.findByText('Informe a senha.')).toBeInTheDocument()
    expect(screen.queryByText('Informe o e-mail.')).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/auth/login'))).toBe(false)
  })

  it('envia quando campos estão preenchidos', async () => {
    const user = userEvent.setup()
    let authenticated = false
    const fetchMock = mockFetch((url) => {
      if (url.endsWith('/auth/me')) {
        return authenticated
          ? new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
          : new Response(null, { status: 401 })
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
    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/auth/login'))).toBe(true)
    })
  })
})

describe('UI-R1-04: estado de validação do VerifyEmail', () => {
  it('com token na URL mostra progresso enquanto pendente e conclui com sucesso', async () => {
    let resolveVerify: (() => void) | null = null
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      if (url.includes('/auth/verify-email')) {
        return new Promise<Response>((resolve) => {
          resolveVerify = () => resolve(new Response(null, { status: 204 }))
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/verificar-email?token=abc123')
    expect(await screen.findByText(/validando o link de verificação/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(resolveVerify).not.toBeNull()
    })
    resolveVerify!()
    expect(await screen.findByText(/e-mail confirmado/i)).toBeInTheDocument()
    expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
  })

  it('não fica preso em "Validando..." após falha e mantém reenvio disponível', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      if (url.includes('/auth/verify-email')) {
        return new Response(JSON.stringify({ title: 'Bad Request', status: 400, detail: 'Token inválido.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/verificar-email?token=invalido')
    expect(await screen.findByText(/verificação não concluída/i)).toBeInTheDocument()
    expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /reenviar verificação/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /reenviar e-mail/i })).toBeInTheDocument()
  })

  it('sem token não exibe estado "Validando..." e mantém formulário manual', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/verificar-email')
    await screen.findByRole('heading', { name: /verificar e-mail/i, level: 1 })
    expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/código de verificação/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /confirmar e-mail/i })).toBeInTheDocument()
  })
})

describe('UI-R1-04: VerifyEmail sob React.StrictMode', () => {
  function renderVerifyEmailUnderStrictMode(initialEntry: string) {
    return render(
      <StrictMode>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/verificar-email" element={<VerifyEmailPage />} />
            <Route path="/login" element={<div>LOGIN_PAGE</div>} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )
  }

  function createDeferredResponse() {
    let resolve!: (response: Response) => void
    let reject!: (error: unknown) => void
    const promise = new Promise<Response>((res, rej) => {
      resolve = res
      reject = rej
    })
    return { promise, resolve, reject }
  }

  function mockVerifyEmailCalls() {
    const calls: Array<{ url: string; deferred: ReturnType<typeof createDeferredResponse> }> = []
    const fetchMock = mockFetch((url) => {
      if (url.includes('/auth/verify-email')) {
        const deferred = createDeferredResponse()
        calls.push({ url, deferred })
        return deferred.promise
      }
      return new Response(null, { status: 404 })
    })
    return { calls, fetchMock }
  }

  it('sucesso sem duplicação: uma única requisição sob StrictMode', async () => {
    const { calls } = mockVerifyEmailCalls()

    renderVerifyEmailUnderStrictMode('/verificar-email?token=abc123')

    expect(await screen.findByText(/validando o link de verificação/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })
    expect(calls).toHaveLength(1)

    calls[0]!.deferred.resolve(new Response(null, { status: 204 }))

    expect(await screen.findByText(/e-mail confirmado/i)).toBeInTheDocument()
    expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })
    expect(calls).toHaveLength(1)
  })

  it('falha sem duplicação: uma única requisição sob StrictMode e reenvio disponível', async () => {
    const { calls } = mockVerifyEmailCalls()

    renderVerifyEmailUnderStrictMode('/verificar-email?token=invalido')

    expect(await screen.findByText(/validando o link de verificação/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })
    expect(calls).toHaveLength(1)

    calls[0]!.deferred.resolve(
      new Response(JSON.stringify({ title: 'Bad Request', status: 400, detail: 'Token inválido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/problem+json' },
      }),
    )

    expect(await screen.findByText(/verificação não concluída/i)).toBeInTheDocument()
    expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /reenviar verificação/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /reenviar e-mail/i })).toBeInTheDocument()
    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })
    expect(calls).toHaveLength(1)
  })

  it('nova tentativa legítima manual após falha automática gera nova requisição', async () => {
    const user = userEvent.setup()
    const { calls } = mockVerifyEmailCalls()

    renderVerifyEmailUnderStrictMode('/verificar-email?token=invalido')

    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })
    calls[0]!.deferred.resolve(
      new Response(JSON.stringify({ title: 'Bad Request', status: 400, detail: 'Token inválido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/problem+json' },
      }),
    )

    expect(await screen.findByText(/verificação não concluída/i)).toBeInTheDocument()
    expect(calls).toHaveLength(1)

    const tokenInput = screen.getByLabelText(/código de verificação/i)
    await user.clear(tokenInput)
    await user.type(tokenInput, 'token-manual')
    await user.click(screen.getByRole('button', { name: /confirmar e-mail/i }))

    await waitFor(() => {
      expect(calls).toHaveLength(2)
    })
    expect(calls).toHaveLength(2)

    calls[1]!.deferred.resolve(new Response(null, { status: 204 }))

    expect(await screen.findByText(/e-mail confirmado/i)).toBeInTheDocument()
    expect(screen.queryByText(/verificação não concluída/i)).not.toBeInTheDocument()
  })

  it('cleanup/desmontagem: resposta obsoleta não atualiza estado e não gera warning', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { calls } = mockVerifyEmailCalls()

    const view = renderVerifyEmailUnderStrictMode('/verificar-email?token=pending')
    expect(await screen.findByText(/validando o link de verificação/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })

    view.unmount()
    calls[0]!.deferred.resolve(new Response(null, { status: 204 }))
    await Promise.resolve()
    await Promise.resolve()

    const actWarnings = consoleError.mock.calls.filter((args) =>
      args.some(
        (arg) =>
          String(arg).includes('not wrapped in act') || String(arg).includes('unmounted component'),
      ),
    )
    consoleError.mockRestore()
    expect(actWarnings).toHaveLength(0)
    expect(calls).toHaveLength(1)
  })

  it('mudança de token: resposta antiga não sobrescreve estado da verificação atual', async () => {
    const calls: Array<{ url: string; body: unknown; deferred: ReturnType<typeof createDeferredResponse> }> = []
    mockFetch((url, init) => {
      if (url.includes('/auth/verify-email')) {
        const deferred = createDeferredResponse()
        let body: unknown = null
        try {
          body = init?.body ? JSON.parse(String(init.body)) : null
        } catch {
          body = null
        }
        calls.push({ url, body, deferred })
        return deferred.promise
      }
      return new Response(null, { status: 404 })
    })

    const view = render(
      <StrictMode>
        <MemoryRouter initialEntries={['/verificar-email?token=token-antigo']}>
          <Routes>
            <Route path="/verificar-email" element={<VerifyEmailPage />} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    await waitFor(() => {
      expect(calls.length).toBeGreaterThan(0)
    })
    const oldCalls = calls.length
    expect(oldCalls).toBe(1)

    view.unmount()

    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/verificar-email?token=token-novo']}>
          <Routes>
            <Route path="/verificar-email" element={<VerifyEmailPage />} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    await waitFor(() => {
      expect(calls).toHaveLength(2)
    })
    expect((calls[0]!.body as { token?: string } | null)?.token).toBe('token-antigo')
    expect((calls[1]!.body as { token?: string } | null)?.token).toBe('token-novo')

    calls[0]!.deferred.resolve(new Response(null, { status: 204 }))
    await Promise.resolve()
    expect(screen.queryByText(/e-mail confirmado/i)).not.toBeInTheDocument()

    calls[1]!.deferred.resolve(
      new Response(JSON.stringify({ title: 'Bad Request', status: 400, detail: 'Token novo inválido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/problem+json' },
      }),
    )

    expect(await screen.findByText(/verificação não concluída/i)).toBeInTheDocument()
    expect(screen.queryByText(/e-mail confirmado/i)).not.toBeInTheDocument()
  })
})

describe('UI-R1-04: transição de token sem desmontagem', () => {
  function createDeferredResponse() {
    let resolve!: (response: Response) => void
    let reject!: (error: unknown) => void
    const promise = new Promise<Response>((res, rej) => {
      resolve = res
      reject = rej
    })
    return { promise, resolve, reject }
  }

  function TokenTransitionHarness() {
    const [, setSearchParams] = useSearchParams()
    return (
      <>
        <VerifyEmailPage />
        <button type="button" onClick={() => setSearchParams({})}>
          clear-token
        </button>
        <button type="button" onClick={() => setSearchParams({ token: 'B' })}>
          set-token-b
        </button>
      </>
    )
  }

  function renderHarness(initialEntry: string) {
    return render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/verificar-email" element={<TokenTransitionHarness />} />
        </Routes>
      </MemoryRouter>
    )
  }

  it('A -> ausência de token: encerra verifying, libera manual e ignora resposta tardia', async () => {
    const user = userEvent.setup()
    const calls: Array<{ body: unknown; deferred: ReturnType<typeof createDeferredResponse> }> = []
    mockFetch((url, init) => {
      if (url.includes('/auth/verify-email')) {
        const deferred = createDeferredResponse()
        let body: unknown = null
        try {
          body = init?.body ? JSON.parse(String(init.body)) : null
        } catch {
          body = null
        }
        calls.push({ body, deferred })
        return deferred.promise
      }
      return new Response(null, { status: 404 })
    })

    renderHarness('/verificar-email?token=A')

    expect(await screen.findByText(/validando o link de verificação/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })
    expect((calls[0]!.body as { token?: string } | null)?.token).toBe('A')

    await user.click(screen.getByRole('button', { name: 'clear-token' }))

    await waitFor(() => {
      expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
    })
    expect(screen.getByLabelText(/código de verificação/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /confirmar e-mail/i })).toBeEnabled()
    expect(calls).toHaveLength(1)

    calls[0]!.deferred.resolve(new Response(null, { status: 204 }))
    await Promise.resolve()
    await Promise.resolve()

    expect(screen.queryByText(/e-mail confirmado/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
    expect(calls).toHaveLength(1)
  })

  it('A -> ausência de token: permite nova tentativa manual após transição', async () => {
    const user = userEvent.setup()
    const calls: Array<{ body: unknown; deferred: ReturnType<typeof createDeferredResponse> }> = []
    mockFetch((url, init) => {
      if (url.includes('/auth/verify-email')) {
        const deferred = createDeferredResponse()
        let body: unknown = null
        try {
          body = init?.body ? JSON.parse(String(init.body)) : null
        } catch {
          body = null
        }
        calls.push({ body, deferred })
        return deferred.promise
      }
      return new Response(null, { status: 404 })
    })

    renderHarness('/verificar-email?token=A')
    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })

    await user.click(screen.getByRole('button', { name: 'clear-token' }))
    await waitFor(() => {
      expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
    })

    calls[0]!.deferred.resolve(new Response(null, { status: 204 }))
    await Promise.resolve()

    const tokenInput = screen.getByLabelText(/código de verificação/i)
    await user.clear(tokenInput)
    await user.type(tokenInput, 'manual-token')
    await user.click(screen.getByRole('button', { name: /confirmar e-mail/i }))

    await waitFor(() => {
      expect(calls).toHaveLength(2)
    })
    expect((calls[1]!.body as { token?: string } | null)?.token).toBe('manual-token')

    calls[1]!.deferred.resolve(new Response(null, { status: 204 }))
    expect(await screen.findByText(/e-mail confirmado/i)).toBeInTheDocument()
    expect(calls).toHaveLength(2)
  })

  it('A -> B sem desmontagem: resposta de A não sobrescreve B e B controla resultado', async () => {
    const user = userEvent.setup()
    const calls: Array<{ body: unknown; deferred: ReturnType<typeof createDeferredResponse> }> = []
    mockFetch((url, init) => {
      if (url.includes('/auth/verify-email')) {
        const deferred = createDeferredResponse()
        let body: unknown = null
        try {
          body = init?.body ? JSON.parse(String(init.body)) : null
        } catch {
          body = null
        }
        calls.push({ body, deferred })
        return deferred.promise
      }
      return new Response(null, { status: 404 })
    })

    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/verificar-email?token=A']}>
          <Routes>
            <Route path="/verificar-email" element={<TokenTransitionHarness />} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    await waitFor(() => {
      expect(calls).toHaveLength(1)
    })
    expect((calls[0]!.body as { token?: string } | null)?.token).toBe('A')

    await user.click(screen.getByRole('button', { name: 'set-token-b' }))

    await waitFor(() => {
      expect(calls).toHaveLength(2)
    })
    expect((calls[1]!.body as { token?: string } | null)?.token).toBe('B')

    calls[0]!.deferred.resolve(new Response(null, { status: 204 }))
    await Promise.resolve()
    await Promise.resolve()

    expect(screen.queryByText(/e-mail confirmado/i)).not.toBeInTheDocument()
    expect(screen.getByText(/validando o link de verificação/i)).toBeInTheDocument()

    calls[1]!.deferred.resolve(
      new Response(JSON.stringify({ title: 'Bad Request', status: 400, detail: 'Token B inválido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/problem+json' },
      }),
    )

    expect(await screen.findByText(/verificação não concluída/i)).toBeInTheDocument()
    expect(screen.queryByText(/e-mail confirmado/i)).not.toBeInTheDocument()
    expect(calls).toHaveLength(2)
  })
})

describe('UI-R1-05: cabeçalho 404 interna', () => {
  it('rota inexistente em /app mostra "Página não encontrada" no cabeçalho', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })
    renderAt('/app/rota-inexistente')
    expect(await screen.findByRole('heading', { name: /página não encontrada/i, level: 1 })).toBeInTheDocument()
  })

  it('rota administrativa válida mantém seu título', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })
    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /perfil do professor/i, level: 1 })).toBeInTheDocument()
  })
})

describe('UI-R1-06: identificadores internos não expostos na interface', () => {
  it('RegisterPage não exibe identificador RF35', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })
    renderAt('/cadastro')
    await screen.findByRole('heading', { name: /criar conta/i, level: 1 })
    expect(screen.queryByText(/RF35/i)).not.toBeInTheDocument()
    expect(screen.getByText(/aceite formal será registrado no primeiro acesso/i)).toBeInTheDocument()
  })

  it('PrivacyPolicyPage não exibe RF35 e preserva informação funcional', () => {
    render(<PrivacyPolicyPage />)
    expect(screen.queryByText(/RF35/i)).not.toBeInTheDocument()
    expect(
      screen.getByText(/Política de Segurança da Informação\s+ainda será incorporada antes do lançamento\./i),
    ).toBeInTheDocument()
  })

  it('AccountPage não exibe RF35/RF44 e preserva informações funcionais', () => {
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/auth/me')) return Promise.resolve(new Response(JSON.stringify({ id: '1', email: 'test@test.com', emailVerificado: true, termosAceitos: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      return Promise.resolve(new Response(null, { status: 404 }))
    }))
    render(
      <MemoryRouter>
        <SessionProvider>
          <AccountPage />
        </SessionProvider>
      </MemoryRouter>,
    )
    expect(screen.queryByText(/RF35/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/RF44/i)).not.toBeInTheDocument()
    expect(screen.getByText(/recomenda-se exportar os dados/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /encerrar conta/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /encerramento de conta/i })).toBeInTheDocument()
  })
})
