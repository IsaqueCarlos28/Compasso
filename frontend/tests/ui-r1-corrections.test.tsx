import { StrictMode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'
import { VerifyEmailPage } from '../src/pages/auth/VerifyEmailPage'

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
    expect(screen.getByLabelText(/token de verificação/i)).toBeInTheDocument()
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

  it('conclui verificação automática com token em StrictMode sem ficar preso', async () => {
    let resolveVerify: (() => void) | null = null
    mockFetch((url) => {
      if (url.includes('/auth/verify-email')) {
        return new Promise<Response>((resolve) => {
          resolveVerify = () => resolve(new Response(null, { status: 204 }))
        })
      }
      return new Response(null, { status: 404 })
    })

    renderVerifyEmailUnderStrictMode('/verificar-email?token=abc123')
    expect(await screen.findByText(/validando o link de verificação/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(resolveVerify).not.toBeNull()
    })
    resolveVerify!()
    expect(await screen.findByText(/e-mail confirmado/i)).toBeInTheDocument()
    expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
  })

  it('mostra falha em StrictMode sem ficar preso em "Validando..."', async () => {
    let rejectVerify: (() => void) | null = null
    mockFetch((url) => {
      if (url.includes('/auth/verify-email')) {
        return new Promise<Response>((_, reject) => {
          rejectVerify = () => reject(new Error('network'))
        })
      }
      return new Response(null, { status: 404 })
    })

    renderVerifyEmailUnderStrictMode('/verificar-email?token=invalido')
    expect(await screen.findByText(/validando o link de verificação/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(rejectVerify).not.toBeNull()
    })
    rejectVerify!()
    expect(await screen.findByText(/verificação não concluída/i)).toBeInTheDocument()
    expect(screen.queryByText(/validando o link de verificação/i)).not.toBeInTheDocument()
  })

  it('desmontagem durante verificação pendente não gera atualização indevida de estado', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    let resolveVerify: (() => void) | null = null
    mockFetch((url) => {
      if (url.includes('/auth/verify-email')) {
        return new Promise<Response>((resolve) => {
          resolveVerify = () => resolve(new Response(null, { status: 204 }))
        })
      }
      return new Response(null, { status: 404 })
    })

    const view = renderVerifyEmailUnderStrictMode('/verificar-email?token=pending')
    expect(await screen.findByText(/validando o link de verificação/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(resolveVerify).not.toBeNull()
    })
    view.unmount()
    resolveVerify!()
    await Promise.resolve()
    await Promise.resolve()
    const actWarnings = consoleError.mock.calls.filter((args) =>
      args.some((arg) => String(arg).includes('not wrapped in act') || String(arg).includes('unmounted component')),
    )
    consoleError.mockRestore()
    expect(actWarnings).toHaveLength(0)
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

describe('UI-R1-06: RF35 não exposto na interface', () => {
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
})
