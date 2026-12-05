import { cleanup, render, screen, waitFor } from '@testing-library/react'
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

const PROFESSOR = {
  id: '019b9f2d-0000-7000-8000-000000000099',
  nome: 'Maria Silva',
  razaoSocial: 'Maria Silva Aulas ME',
  cnpj: '12345678000195',
  emailContato: 'contato@exemplo.test',
  telefoneContato: '11999990000',
  instagramUrl: 'https://instagram.com/exemplo',
}

const PUBLIC_PROFILE = {
  id: '019b9f2d-0000-7000-8000-000000000088',
  slug: 'maria-silva',
  titulo: 'Aulas de Música',
  apresentacao: 'Apresentação teste',
  whatsappNumero: '5511999990000',
  whatsappMensagem: 'Olá',
  mostrarValores: true,
  publicado: true,
  publicadoEm: '2026-11-20T10:00:00Z',
  emailContato: 'contato@exemplo.test',
  telefoneContato: '11999990000',
  instagramUrl: 'https://instagram.com/exemplo',
  modalidades: [
    {
      id: '019b9f2d-0000-7000-8000-000000000077',
      nome: 'Violão',
      formato: 'INDIVIDUAL',
      descricao: 'Aulas individuais',
      valor: 120,
      valorAtualizadoEm: '2026-11-20T10:00:00Z',
      duracaoMinutos: 60,
      publicada: true,
    },
  ],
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
  localStorage.clear()
})

describe('Public page editor', () => {
  it('loads profile, previews locally, and publishes snapshot', async () => {
    const user = userEvent.setup()
    const calls: Array<{ url: string; method: string }> = []
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      calls.push({ url, method })
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil') && method === 'GET') return new Response(JSON.stringify(PUBLIC_PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil/publicacao') && method === 'POST') {
        const body = JSON.parse(String(init?.body))
        return new Response(JSON.stringify({ ...PUBLIC_PROFILE, ...body }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica')
    expect(await screen.findByDisplayValue('maria-silva')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /pré-visualizar/i }))
    expect(await screen.findByRole('heading', { name: /prévia da página pública/i })).toBeInTheDocument()
    expect(screen.getByText(/não publica nada automaticamente/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /voltar a editar/i }))
    expect(await screen.findByDisplayValue('maria-silva')).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/título/i))
    await user.type(screen.getByLabelText(/título/i), 'Novo título')
    await user.click(screen.getByRole('button', { name: /pré-visualizar/i }))
    expect(await screen.findByRole('heading', { name: /prévia da página pública/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^publicar$/i }))

    expect(await screen.findByText(/página pública publicada com sucesso/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/publico/perfil/publicacao') && c.method === 'POST')).toBe(true)
    })
  })

  it('blocks reserved slugs perfil and indicadores with contract semantics', async () => {
    const user = userEvent.setup()
    const calls: Array<{ url: string; method: string }> = []
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      calls.push({ url, method })
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil') && method === 'GET') return new Response(JSON.stringify(PUBLIC_PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil/publicacao') && method === 'POST') return new Response(JSON.stringify(PUBLIC_PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica')
    const slugInput = await screen.findByDisplayValue('maria-silva')

    for (const reserved of ['perfil', ' indicadores ']) {
      await user.clear(slugInput)
      await user.type(slugInput, reserved)
      await user.click(screen.getByRole('button', { name: /pré-visualizar/i }))
      const expected = reserved.trim()
      expect(await screen.findByText(`O slug "${expected}" é reservado.`)).toBeInTheDocument()
    }

    await user.clear(slugInput)
    await user.type(slugInput, 'Perfil')
    await user.click(screen.getByRole('button', { name: /pré-visualizar/i }))
    expect(await screen.findByRole('heading', { name: /prévia da página pública/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^publicar$/i }))
    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/publico/perfil/publicacao') && c.method === 'POST')).toBe(true)
    })
  })
})

describe('Public page by slug', () => {
  it('renders public page and registers visit', async () => {
    const calls: string[] = []
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      calls.push(`${method} ${url}`)
      if (url.endsWith('/publico/maria-silva') && method === 'GET') {
        return new Response(JSON.stringify({
          nome: 'Maria Silva',
          razaoSocial: 'Maria Silva Aulas ME',
          cnpj: '12345678000195',
          titulo: 'Aulas de Música',
          apresentacao: 'Olá',
          modalidades: [{ id: '1', nome: 'Violão', formato: 'INDIVIDUAL', descricao: null, valor: 120, valorAtualizadoEm: null, duracaoMinutos: 60, publicada: true }],
          mostrarValores: true,
          publicado: true,
          emailContato: null,
          telefoneContato: null,
          instagramUrl: null,
          whatsappNumero: '5511999990000',
          whatsappMensagem: 'Oi',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.includes('/eventos') && method === 'POST') return new Response(null, { status: 204 })
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })

    renderAt('/p/maria-silva')
    expect(await screen.findByRole('heading', { name: /aulas de música/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /conversar no whatsapp/i })).toHaveAttribute('href', expect.stringContaining('wa.me/5511999990000'))
    await waitFor(() => {
      expect(calls.some((c) => c.includes('/publico/maria-silva/eventos') && c.startsWith('POST'))).toBe(true)
    })
  })

  it('shows unavailable state on 404', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      if (url.includes('/publico/nao-existe')) return new Response(JSON.stringify({ title: 'Not Found', status: 404 }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } })
      return new Response(null, { status: 404 })
    })

    renderAt('/p/nao-existe')
    expect(await screen.findByText(/página pública não está disponível/i)).toBeInTheDocument()
  })

  it('keeps public page usable when visit analytics registration fails', async () => {
    const calls: string[] = []
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      calls.push(`${method} ${url}`)
      if (url.endsWith('/publico/maria-silva') && method === 'GET') {
        return new Response(JSON.stringify({
          nome: 'Maria Silva',
          razaoSocial: 'Maria Silva Aulas ME',
          cnpj: '12345678000195',
          titulo: 'Aulas de Música',
          apresentacao: 'Olá',
          modalidades: [{ id: '1', nome: 'Violão', formato: 'INDIVIDUAL', descricao: null, valor: 120, valorAtualizadoEm: null, duracaoMinutos: 60, publicada: true }],
          mostrarValores: true,
          publicado: true,
          emailContato: null,
          telefoneContato: null,
          instagramUrl: null,
          whatsappNumero: '5511999990000',
          whatsappMensagem: 'Oi',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.includes('/eventos') && method === 'POST') {
        return new Response(JSON.stringify({ title: 'Erro interno', status: 500 }), { status: 500, headers: { 'Content-Type': 'application/problem+json' } })
      }
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })

    renderAt('/p/maria-silva')
    expect(await screen.findByRole('heading', { name: /aulas de música/i })).toBeInTheDocument()
    const cta = screen.getByRole('link', { name: /conversar no whatsapp/i })
    expect(cta).toHaveAttribute('href', expect.stringContaining('wa.me/5511999990000'))
    await waitFor(() => {
      expect(calls.some((c) => c.includes('/publico/maria-silva/eventos') && c.startsWith('POST'))).toBe(true)
    })
    expect(screen.queryByText(/não foi possível carregar a página pública/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/página pública não está disponível/i)).not.toBeInTheDocument()
  })
})
