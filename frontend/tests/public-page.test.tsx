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
  fotoUrl: null,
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
    expect(await screen.findByRole('heading', { name: /prévia local/i })).toBeInTheDocument()
    expect(screen.getByText(/esta prévia não foi persistida/i)).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/título/i))
    await user.type(screen.getByLabelText(/título/i), 'Novo título')
    await user.click(screen.getByRole('button', { name: /^publicar$/i }))

    expect(await screen.findByText(/página pública publicada com sucesso/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/publico/perfil/publicacao') && c.method === 'POST')).toBe(true)
    })
  })

  it('edits the profile photo URL, validates it, and removes the photo', async () => {
    const user = userEvent.setup()
    const posts: Array<Record<string, unknown>> = []
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil') && method === 'GET') {
        return new Response(JSON.stringify({ ...PUBLIC_PROFILE, fotoUrl: 'https://exemplo.test/atual.jpg' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil/publicacao') && method === 'POST') {
        const body = JSON.parse(String(init?.body))
        posts.push(body)
        return new Response(JSON.stringify({ ...PUBLIC_PROFILE, ...body }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica')
    const fotoInput = await screen.findByLabelText(/foto de perfil \(url\)/i)
    expect(fotoInput).toHaveValue('https://exemplo.test/atual.jpg')
    expect(await screen.findByRole('img', { name: /prévia da foto de perfil de maria silva/i })).toHaveAttribute('src', 'https://exemplo.test/atual.jpg')

    await user.clear(fotoInput)
    await user.type(fotoInput, 'javascript:alert(1)')
    await user.click(screen.getByRole('button', { name: /^publicar$/i }))
    expect(await screen.findByText(/informe uma url de imagem http ou https válida/i)).toBeInTheDocument()
    expect(posts).toHaveLength(0)

    await user.clear(fotoInput)
    await user.type(fotoInput, 'https://exemplo.test/nova.jpg')
    await user.click(screen.getByRole('button', { name: /^publicar$/i }))
    expect(await screen.findByText(/página pública publicada com sucesso/i)).toBeInTheDocument()
    await waitFor(() => expect(posts).toHaveLength(1))
    expect(posts[0]?.fotoUrl).toBe('https://exemplo.test/nova.jpg')

    await user.click(screen.getByRole('button', { name: /remover foto/i }))
    expect(fotoInput).toHaveValue('')
    expect(await screen.findByText('MS')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^publicar$/i }))
    await waitFor(() => expect(posts).toHaveLength(2))
    expect(posts[1]?.fotoUrl).toBeNull()
  })

  it('blocks reserved slugs perfil and indicadores with contract semantics', async () => {    const user = userEvent.setup()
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
      await user.click(screen.getByRole('button', { name: /^publicar$/i }))
      const expected = reserved.trim()
      expect(await screen.findByText(`O slug "${expected}" é reservado.`)).toBeInTheDocument()
    }

    await user.clear(slugInput)
    await user.type(slugInput, 'Perfil')
    await user.click(screen.getByRole('button', { name: /^publicar$/i }))
    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/publico/perfil/publicacao') && c.method === 'POST')).toBe(true)
    })
    expect(screen.queryByText(/é reservado\./i)).not.toBeInTheDocument()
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
    expect(screen.getByRole('link', { name: /falar no whatsapp/i })).toHaveAttribute('href', expect.stringContaining('wa.me/5511999990000'))
    expect(screen.getByText('Aula individual · 60 min')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /falar pelo whatsapp/i })).toHaveAttribute('href', expect.stringContaining('wa.me/5511999990000'))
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
    const cta = screen.getByRole('link', { name: /falar pelo whatsapp/i })
    expect(cta).toHaveAttribute('href', expect.stringContaining('wa.me/5511999990000'))
    await waitFor(() => {
      expect(calls.some((c) => c.includes('/publico/maria-silva/eventos') && c.startsWith('POST'))).toBe(true)
    })
    expect(screen.queryByText(/não foi possível carregar a página pública/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/página pública não está disponível/i)).not.toBeInTheDocument()
  })

  it('renders the redesigned sections and respects hidden values and missing WhatsApp', async () => {
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/publico/maria-silva') && method === 'GET') {
        return new Response(JSON.stringify({
          nome: 'Maria Silva',
          razaoSocial: 'Maria Silva Aulas ME',
          cnpj: '12345678000195',
          titulo: 'Aulas de Música',
          apresentacao: 'Apresentação teste',
          modalidades: [{ id: '1', nome: 'Violão', formato: 'INDIVIDUAL', descricao: 'Do zero ao avançado', valor: 120, valorAtualizadoEm: null, duracaoMinutos: 60, publicada: true }],
          mostrarValores: false,
          publicado: true,
          emailContato: 'contato@exemplo.test',
          telefoneContato: null,
          instagramUrl: 'https://instagram.com/exemplo',
          whatsappNumero: null,
          whatsappMensagem: null,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.includes('/eventos') && method === 'POST') return new Response(null, { status: 204 })
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })

    renderAt('/p/maria-silva')

    expect(await screen.findByRole('heading', { name: /aulas de música/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /conteúdos/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Violão' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /modalidades/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /aula individual/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /valores/i })).toBeInTheDocument()
    expect(screen.getByText(/não são divulgados publicamente/i)).toBeInTheDocument()
    expect(screen.getByText(/whatsapp não está disponível/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ver canais de contato/i })).toHaveAttribute('href', '#contato')
    expect(screen.getByText(/CNPJ 12\.345\.678\/0001-95/)).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /navegação da página pública/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sobre' })).toHaveAttribute('href', '#sobre')
    expect(screen.getByRole('link', { name: 'Modalidades' })).toHaveAttribute('href', '#modalidades')
    expect(screen.getByRole('link', { name: 'Valores' })).toHaveAttribute('href', '#valores')
    expect(screen.getByRole('link', { name: 'Contato' })).toHaveAttribute('href', '#contato')
    expect(screen.getByRole('link', { name: /política de privacidade/i })).toHaveAttribute('href', '/politica-privacidade')
    expect(screen.getByRole('link', { name: /instagram/i })).toHaveAttribute('href', 'https://instagram.com/exemplo')
  })

  it('renders the profile photo and falls back to initials when the image fails', async () => {
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/publico/maria-silva') && method === 'GET') {
        return new Response(JSON.stringify({
          nome: 'Maria Silva',
          razaoSocial: 'Maria Silva Aulas ME',
          cnpj: '12345678000195',
          titulo: 'Aulas de Música',
          apresentacao: 'Apresentação teste',
          fotoUrl: 'https://exemplo.test/foto.jpg',
          modalidades: [],
          mostrarValores: false,
          publicado: true,
          emailContato: null,
          telefoneContato: null,
          instagramUrl: null,
          whatsappNumero: null,
          whatsappMensagem: null,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.includes('/eventos') && method === 'POST') return new Response(null, { status: 204 })
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })

    renderAt('/p/maria-silva')

    const foto = await screen.findByRole('img', { name: /foto de perfil de maria silva/i })
    expect(foto).toHaveAttribute('src', 'https://exemplo.test/foto.jpg')
    expect(foto).toHaveClass('pp-avatar-foto')
    expect(screen.queryByText('MS')).not.toBeInTheDocument()

    fireEvent.error(foto)

    expect(screen.queryByRole('img', { name: /foto de perfil de maria silva/i })).not.toBeInTheDocument()
    expect(screen.getByText('MS')).toBeInTheDocument()
  })

  it('keeps the about section safe when there is no contact channel', async () => {
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/publico/maria-silva') && method === 'GET') {
        return new Response(JSON.stringify({
          nome: 'Maria Silva',
          razaoSocial: 'Maria Silva Aulas ME',
          cnpj: '12345678000195',
          titulo: 'Aulas de Música',
          apresentacao: 'Apresentação teste',
          modalidades: [],
          mostrarValores: false,
          publicado: true,
          emailContato: null,
          telefoneContato: null,
          instagramUrl: null,
          whatsappNumero: null,
          whatsappMensagem: null,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.includes('/eventos') && method === 'POST') return new Response(null, { status: 204 })
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })

    renderAt('/p/maria-silva')

    expect(await screen.findByRole('heading', { name: /aulas de música/i })).toBeInTheDocument()
    expect(screen.getByText('Maria Silva')).toBeInTheDocument()
    expect(screen.getByText(/contato não informado/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /whatsapp/i })).not.toBeInTheDocument()
  })
})
