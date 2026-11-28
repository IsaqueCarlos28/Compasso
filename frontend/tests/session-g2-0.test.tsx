import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'
import { apiRequest, onSessionExpired } from '../src/services/api/client'

const AUTH_USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

function problem(code: string | undefined, status = 401) {
  return { type: 'about:blank', title: 'Erro', status, detail: 'Detalhe', ...(code ? { code } : {}) }
}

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

describe('G2.0 - sessão expirada estrita', () => {
  it('401 UNAUTHORIZED em endpoint autenticado notifica e muda para anonymous', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/professor')) {
        return new Response(JSON.stringify(problem('UNAUTHORIZED')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /perfil do professor/i, level: 1 })).toBeInTheDocument()

    await expect(apiRequest('/professor')).rejects.toMatchObject({ status: 401 })
    expect(listener).toHaveBeenCalled()
    expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
    unsub()
  })

  it('401 INVALID_CREDENTIALS não notifica nem limpa sessão', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/account/exportacao')) {
        return new Response(JSON.stringify(problem('INVALID_CREDENTIALS')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/conta')
    expect(await screen.findByRole('heading', { name: /^conta$/i, level: 1 })).toBeInTheDocument()
    await expect(apiRequest('/account/exportacao', { method: 'POST' })).rejects.toMatchObject({ status: 401 })
    expect(listener).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: /^conta$/i, level: 1 })).toBeInTheDocument()
    unsub()
  })

  it('401 sem Problem Details não notifica nem limpa sessão', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/professor')) {
        return new Response(null, { status: 401 })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /perfil do professor/i, level: 1 })).toBeInTheDocument()
    await expect(apiRequest('/professor')).rejects.toMatchObject({ status: 401 })
    expect(listener).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: /perfil do professor/i, level: 1 })).toBeInTheDocument()
    unsub()
  })

  it('401 com código ausente não notifica nem limpa sessão', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/professor')) {
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, detail: 'x' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/perfil')
    expect(await screen.findByRole('heading', { name: /perfil do professor/i, level: 1 })).toBeInTheDocument()
    await expect(apiRequest('/professor')).rejects.toMatchObject({ status: 401 })
    expect(listener).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: /perfil do professor/i, level: 1 })).toBeInTheDocument()
    unsub()
  })

  it('401 em /publico/indicadores com UNAUTHORIZED notifica', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/publico/indicadores')) {
        return new Response(JSON.stringify(problem('UNAUTHORIZED')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })
    await expect(apiRequest('/publico/indicadores')).rejects.toMatchObject({ status: 401 })
    expect(listener).toHaveBeenCalledTimes(1)
    unsub()
  })

  it('401 em /publico/perfil com UNAUTHORIZED notifica', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/publico/perfil')) {
        return new Response(JSON.stringify(problem('UNAUTHORIZED')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })
    await expect(apiRequest('/publico/perfil')).rejects.toMatchObject({ status: 401 })
    expect(listener).toHaveBeenCalledTimes(1)
    unsub()
  })

  it('401 em endpoint de exportação com UNAUTHORIZED notifica', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/account/exportacao')) {
        return new Response(JSON.stringify(problem('UNAUTHORIZED')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })
    await expect(apiRequest('/account/exportacao', { method: 'POST' })).rejects.toMatchObject({ status: 401 })
    expect(listener).toHaveBeenCalledTimes(1)
    unsub()
  })

  it('401 em endpoint de encerramento com UNAUTHORIZED notifica', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/account/encerramento')) {
        return new Response(JSON.stringify(problem('UNAUTHORIZED')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })
    await expect(apiRequest('/account/encerramento', { method: 'POST' })).rejects.toMatchObject({ status: 401 })
    expect(listener).toHaveBeenCalledTimes(1)
    unsub()
  })
})

describe('G2.0 - logout estrito', () => {
  it('logout com 401 UNAUTHORIZED limpa estado e converge para anônimo', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/auth/logout')) {
        return new Response(JSON.stringify(problem('UNAUTHORIZED')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')
    expect(await screen.findByRole('heading', { name: /visão geral/i, level: 1 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^sair$/i }))
    expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
  })

  it('logout com 401 sem código reconhecido preserva estado e apresenta erro', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/auth/logout')) {
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401 }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')
    expect(await screen.findByRole('heading', { name: /visão geral/i, level: 1 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^sair$/i }))
    expect(await screen.findByText(/não foi possível sair/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /visão geral/i, level: 1 })).toBeInTheDocument()
  })

  it('logout com 401 INVALID_CREDENTIALS preserva estado e apresenta erro', async () => {
    const user = userEvent.setup()
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/auth/logout')) {
        return new Response(JSON.stringify(problem('INVALID_CREDENTIALS')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')
    expect(await screen.findByRole('heading', { name: /visão geral/i, level: 1 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^sair$/i }))
    expect(await screen.findByText(/não foi possível sair/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /visão geral/i, level: 1 })).toBeInTheDocument()
  })

  it('logout com 403, 5xx ou falha de rede preserva estado e permite nova tentativa', async () => {
    const user = userEvent.setup()
    let logoutCalls = 0
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(AUTH_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/auth/logout')) {
        logoutCalls += 1
        if (logoutCalls === 1) {
          return new Response(JSON.stringify({ title: 'Forbidden', status: 403, code: 'FORBIDDEN' }), {
            status: 403,
            headers: { 'Content-Type': 'application/problem+json' },
          })
        }
        if (logoutCalls === 2) {
          return new Response(JSON.stringify({ title: 'Erro', status: 500, code: 'INTERNAL' }), {
            status: 500,
            headers: { 'Content-Type': 'application/problem+json' },
          })
        }
        if (logoutCalls === 3) {
          return Promise.reject(new Error('network down'))
        }
        return new Response(null, { status: 204 })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')
    expect(await screen.findByRole('heading', { name: /visão geral/i, level: 1 })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^sair$/i }))
    expect(await screen.findByText(/não foi possível sair/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /visão geral/i, level: 1 })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(await screen.findByText(/não foi possível sair/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(await screen.findByText(/não foi possível sair/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /visão geral/i, level: 1 })).toBeInTheDocument()
  })
})

describe('G2.0 - refresh classificação estrita', () => {
  it('refresh com 401 sem Problem Details leva a unavailable, não anonymous', async () => {
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(null, { status: 401 })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')
    expect(await screen.findByText(/indisponível/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /entrar/i, level: 1 })).not.toBeInTheDocument()
  })

  it('refresh com 401 INVALID_CREDENTIALS leva a unavailable, não anonymous', async () => {
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(problem('INVALID_CREDENTIALS')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')
    expect(await screen.findByText(/indisponível/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /entrar/i, level: 1 })).not.toBeInTheDocument()
  })

  it('refresh com 401 com código ausente leva a unavailable, não anonymous', async () => {
    mockFetch((url) => {
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify({ title: 'Unauthorized', status: 401, detail: 'x' }), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app')
    expect(await screen.findByText(/indisponível/i)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /entrar/i, level: 1 })).not.toBeInTheDocument()
  })
})

describe('G2.0 - notificações repetidas', () => {
  it('não notifica recursivamente durante notificações repetidas', async () => {
    const listener = vi.fn()
    const unsub = onSessionExpired(listener)
    mockFetch((url) => {
      if (url.includes('/professor')) {
        return new Response(JSON.stringify(problem('UNAUTHORIZED')), {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      }
      return new Response(null, { status: 404 })
    })

    await expect(apiRequest('/professor')).rejects.toMatchObject({ status: 401 })
    await expect(apiRequest('/professor')).rejects.toMatchObject({ status: 401 })
    expect(listener).toHaveBeenCalledTimes(2)
    unsub()
  })
})
