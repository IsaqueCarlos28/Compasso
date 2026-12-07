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
        return new Response(
          JSON.stringify({
            type: 'about:blank',
            title: 'Forbidden',
            status: 403,
            code: 'EMAIL_NOT_VERIFIED',
            detail: 'Confirme o endereço de e-mail antes de acessar.',
          }),
          {
            status: 403,
            headers: { 'Content-Type': 'application/problem+json' },
          },
        )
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

    expect(await screen.findByText(/pedido recebido/i)).toBeInTheDocument()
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
      await screen.findByText(/use de 8 a 72 caracteres/i),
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
    expect(screen.getByText(/entre na sua conta para continuar/i)).toBeInTheDocument()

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
      await screen.findByRole('heading', { name: /início/i, level: 1 }),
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
      await screen.findByRole('heading', { name: /início/i, level: 1 }),
    ).toBeInTheDocument()
  })
})

describe('G2.1 auth flows', () => {
  it('register 429 shows Retry-After guidance', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      if (url.endsWith('/auth/register'))
        return new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'RATE_LIMITED' }), {
          status: 429,
          headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '30' },
        })
      return new Response(null, { status: 404 })
    })

    renderAt('/cadastro')
    await screen.findByRole('heading', { name: /criar conta/i, level: 1 })
    await user.type(screen.getByLabelText(/^nome$/i), 'Professor Teste')
    await user.type(screen.getByLabelText(/razão social/i), 'Escola Teste')
    await user.type(screen.getByLabelText(/^cnpj$/i), 'A1B2C3D4E5F600')
    await user.type(screen.getByLabelText(/^e-mail$/i), 'pessoa@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.type(screen.getByLabelText(/confirmar senha/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /criar conta/i }))

    expect(await screen.findByText(/aguarde antes de tentar novamente/i)).toBeInTheDocument()
    expect(screen.getByText(/30 segundos/i)).toBeInTheDocument()
  })

  it('verify-email 204 confirms email', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      if (url.endsWith('/auth/verify-email')) return new Response(null, { status: 204 })
      return new Response(null, { status: 404 })
    })

    renderAt('/verificar-email')
    await screen.findByRole('heading', { name: /verificar e-mail/i, level: 1 })
    await user.type(screen.getByLabelText(/código de verificação/i), 'token-valido')
    await user.click(screen.getByRole('button', { name: /confirmar e-mail/i }))

    expect(await screen.findByText(/sua conta foi verificada com sucesso/i)).toBeInTheDocument()
  })

  it('verify-email 409 shows invalid/expired token', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      if (url.endsWith('/auth/verify-email'))
        return new Response(JSON.stringify({ title: 'Conflict', status: 409, code: 'TOKEN_INVALID_OR_EXPIRED' }), {
          status: 409,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      return new Response(null, { status: 404 })
    })

    renderAt('/verificar-email?token=token-expirado')
    expect(await screen.findByText(/já foi utilizado ou não é mais válido/i)).toBeInTheDocument()
  })

  it('resend verification 202 is generic and 429 respects Retry-After', async () => {
    const user = userEvent.setup()
    let resendCalls = 0
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      if (url.endsWith('/auth/verification/resend')) {
        resendCalls += 1
        if (resendCalls === 1) return new Response(null, { status: 202 })
        return new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'RATE_LIMITED' }), {
          status: 429,
          headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '45' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/verificar-email')
    await screen.findByRole('heading', { name: /verificar e-mail/i, level: 1 })
    const emailInput = screen.getByLabelText(/^e-mail$/i)
    await user.type(emailInput, 'pessoa@exemplo.test')
    await user.click(screen.getByRole('button', { name: /reenviar e-mail/i }))
    expect(await screen.findByText(/se o endereço informado estiver cadastrado/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /reenviar e-mail/i }))
    expect(await screen.findByText(/45 segundos/i)).toBeInTheDocument()
  })

  it('password recovery 202 is generic and does not reveal account existence', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      if (url.endsWith('/auth/password-recovery')) return new Response(null, { status: 202 })
      return new Response(null, { status: 404 })
    })

    renderAt('/recuperar-senha')
    await screen.findByRole('heading', { name: /recuperar senha/i, level: 1 })
    await user.type(screen.getByLabelText(/e-mail/i), 'inexistente@exemplo.test')
    await user.click(screen.getByRole('button', { name: /enviar instruções/i }))

    expect(await screen.findByText(/se o endereço informado estiver cadastrado/i)).toBeInTheDocument()
    expect(screen.queryByText(/não existe/i)).not.toBeInTheDocument()
  })

  it('password recovery confirm 204, policy error and invalid token', async () => {
    const user = userEvent.setup()
    let confirmCalls = 0
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      if (url.endsWith('/auth/password-recovery/confirm')) {
        confirmCalls += 1
        if (confirmCalls === 1) {
          return new Response(
            JSON.stringify({
              title: 'Bad Request',
              status: 400,
              code: 'INVALID_PASSWORD_POLICY',
              errors: [{ field: 'novaSenha', code: 'INVALID_VALUE', message: 'Use de 8 a 72 caracteres, com pelo menos uma letra e um número. Em senhas longas, acentos e emojis reduzem esse limite.' }],
            }),
            { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
          )
        }
        if (confirmCalls === 2) {
          return new Response(JSON.stringify({ title: 'Conflict', status: 409, code: 'TOKEN_INVALID_OR_EXPIRED' }), {
            status: 409,
            headers: { 'Content-Type': 'application/problem+json' },
          })
        }
        return new Response(null, { status: 204 })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/redefinir-senha?token=token-inicial')
    await screen.findByRole('heading', { name: /redefinir senha/i, level: 1 })
    await user.type(screen.getByLabelText(/^nova senha$/i), 'Senha123')
    await user.type(screen.getByLabelText(/confirmar nova senha/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /redefinir senha/i }))
    expect(await screen.findByText(/de 8 a 72 caracteres/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /redefinir senha/i }))
    expect(await screen.findByText(/inválido, expirou ou já foi utilizado/i)).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/código de recuperação/i))
    await user.type(screen.getByLabelText(/código de recuperação/i), 'token-valido')
    await user.click(screen.getByRole('button', { name: /redefinir senha/i }))
    expect(await screen.findByText(/senha foi alterada com sucesso/i)).toBeInTheDocument()
  })

  it('login 429 with Retry-After shows wait time and keeps form state', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      if (url.endsWith('/auth/login'))
        return new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'ACCOUNT_LOCKED' }), {
          status: 429,
          headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '60' },
        })
      return new Response(null, { status: 404 })
    })

    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.type(screen.getByLabelText(/e-mail/i), 'pessoa@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByText(/tente novamente em cerca de 1 minuto/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('pessoa@exemplo.test')
    expect(screen.getByLabelText(/^senha$/i)).toHaveValue('Senha123')
    expect(screen.queryByText(/ainda não foi verificada/i)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
  })

  it('login 429 without valid Retry-After uses fallback without clearing session state', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.endsWith('/auth/me'))
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      if (url.endsWith('/auth/login'))
        return new Response(JSON.stringify({ title: 'Too Many Requests', status: 429, code: 'RATE_LIMITED' }), {
          status: 429,
          headers: { 'Content-Type': 'application/problem+json', 'Retry-After': 'invalid' },
        })
      return new Response(null, { status: 404 })
    })

    renderAt('/login')
    await screen.findByRole('heading', { name: /entrar/i, level: 1 })
    await user.type(screen.getByLabelText(/e-mail/i), 'pessoa@exemplo.test')
    await user.type(screen.getByLabelText(/^senha$/i), 'Senha123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByText(/muitas tentativas\. aguarde antes de tentar novamente\.$/i)).toBeInTheDocument()
    expect(screen.queryByText(/segundo|minuto/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('pessoa@exemplo.test')
    expect(screen.getByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
  })
})
