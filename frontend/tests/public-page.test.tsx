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

const PUBLIC_PAGE = {
  nome: 'Maria Silva',
  razaoSocial: 'Maria Silva Aulas ME',
  cnpj: '12345678000195',
  titulo: 'Aulas de Música',
  apresentacao: 'Olá',
  modalidades: [
    {
      id: '1',
      nome: 'Violão',
      formato: 'INDIVIDUAL',
      descricao: null,
      valor: 120,
      valorAtualizadoEm: null,
      duracaoMinutos: 60,
      publicada: true,
    },
  ],
  mostrarValores: true,
  publicado: true,
  emailContato: null,
  telefoneContato: null,
  instagramUrl: null,
  whatsappNumero: '5511999990000',
  whatsappMensagem: 'Oi',
}

function mockPublicPageFetch(overrides: Partial<typeof PUBLIC_PAGE> = {}) {
  mockFetch((url, init) => {
    const method = (init?.method ?? 'GET').toUpperCase()
    if (url.endsWith('/publico/maria-silva') && method === 'GET') {
      return new Response(JSON.stringify({ ...PUBLIC_PAGE, ...overrides }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    if (url.includes('/eventos') && method === 'POST') return new Response(null, { status: 204 })
    if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
    return new Response(null, { status: 404 })
  })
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

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.localStorage.clear()
  document.documentElement.scrollTop = 0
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

  it('uploads a photo with loading feedback and fills the preview', async () => {
    const user = userEvent.setup()
    const upload = deferred<Response>()
    const uploadBodies: BodyInit[] = []
    const posts: Array<Record<string, unknown>> = []

    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil') && method === 'GET') return new Response(JSON.stringify(PUBLIC_PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil/foto') && method === 'POST') {
        uploadBodies.push(init?.body as BodyInit)
        return upload.promise
      }
      if (url.endsWith('/publico/perfil/publicacao') && method === 'POST') {
        const body = JSON.parse(String(init?.body))
        posts.push(body)
        return new Response(JSON.stringify({ ...PUBLIC_PROFILE, ...body }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica')
    const fileInput = await screen.findByLabelText(/selecionar imagem de perfil/i)
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'nova.png', { type: 'image/png' })

    await user.upload(fileInput, file)
    expect(await screen.findByText(/arquivo selecionado: nova\.png/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /enviar foto/i }))
    expect(await screen.findByText(/enviando foto/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^publicar$/i })).toBeDisabled()

    upload.resolve(new Response(JSON.stringify({ fotoUrl: 'https://cdn.exemplo.test/nova.png' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))

    expect(await screen.findByText(/foto enviada/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/foto de perfil \(url\)/i)).toHaveValue('https://cdn.exemplo.test/nova.png')
    expect(screen.getByRole('img', { name: /prévia da foto de perfil de maria silva/i })).toHaveAttribute('src', 'https://cdn.exemplo.test/nova.png')
    expect(screen.queryByText(/arquivo selecionado: nova\.png/i)).not.toBeInTheDocument()
    expect(uploadBodies).toHaveLength(1)
    expect(uploadBodies[0]).toBeInstanceOf(FormData)
    expect((uploadBodies[0] as FormData).get('arquivo')).toBe(file)

    await user.click(screen.getByRole('button', { name: /^publicar$/i }))
    await waitFor(() => expect(posts).toHaveLength(1))
    expect(posts[0]?.fotoUrl).toBe('https://cdn.exemplo.test/nova.png')
  })

  it('shows an upload error, keeps the selected file, and retries', async () => {
    const user = userEvent.setup()
    const failedUpload = deferred<Response>()
    let uploadAttempts = 0

    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil') && method === 'GET') return new Response(JSON.stringify({ ...PUBLIC_PROFILE, fotoUrl: 'https://exemplo.test/atual.jpg' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil/foto') && method === 'POST') {
        uploadAttempts += 1
        if (uploadAttempts === 1) return failedUpload.promise
        return new Response(JSON.stringify({ fotoUrl: 'https://cdn.exemplo.test/retry.png' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica')
    const fileInput = await screen.findByLabelText(/selecionar imagem de perfil/i)
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'tentativa.jpg', { type: 'image/jpeg' })

    await user.upload(fileInput, file)
    await user.click(screen.getByRole('button', { name: /enviar foto/i }))

    failedUpload.resolve(new Response(JSON.stringify({
      title: 'Serviço indisponível',
      detail: 'O upload de fotos está temporariamente indisponível. Tente novamente mais tarde.',
      status: 503,
      code: 'FOTO_STORAGE_INDISPONIVEL',
    }), { status: 503, headers: { 'Content-Type': 'application/problem+json' } }))

    expect(await screen.findByText(/temporariamente indisponível/i)).toBeInTheDocument()
    expect(screen.getByText(/arquivo selecionado: tentativa\.jpg/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/foto de perfil \(url\)/i)).toHaveValue('https://exemplo.test/atual.jpg')
    expect(screen.getByRole('img', { name: /prévia da foto de perfil de maria silva/i })).toHaveAttribute('src', 'https://exemplo.test/atual.jpg')

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))

    expect(await screen.findByText(/foto enviada/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/foto de perfil \(url\)/i)).toHaveValue('https://cdn.exemplo.test/retry.png')
    expect(uploadAttempts).toBe(2)
  })

  it('rejects an unsupported file type before calling the upload endpoint', async () => {
    const uploads: string[] = []

    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil') && method === 'GET') return new Response(JSON.stringify(PUBLIC_PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil/foto') && method === 'POST') {
        uploads.push(url)
        return new Response(JSON.stringify({ fotoUrl: 'https://cdn.exemplo.test/nova.png' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica')
    const fileInput = await screen.findByLabelText(/selecionar imagem de perfil/i)
    const file = new File(['conteúdo'], 'nota.txt', { type: 'text/plain' })

    fireEvent.change(fileInput, { target: { files: [file] } })

    expect(await screen.findByText(/escolha uma imagem jpeg, png ou webp/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /enviar foto/i })).not.toBeInTheDocument()
    expect(uploads).toHaveLength(0)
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

  it('alterna entre modo claro e noturno e persiste a escolha', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem('compasso.public-page.theme', 'claro')
    mockPublicPageFetch()

    renderAt('/p/maria-silva')
    await screen.findByRole('heading', { name: /aulas de música/i })

    const pagina = document.querySelector('.public-page')
    expect(pagina).toHaveAttribute('data-theme', 'claro')

    const alternarParaEscuro = screen.getByRole('button', { name: /ativar modo noturno/i })
    expect(alternarParaEscuro).toHaveAttribute('title', 'Ativar modo noturno')
    await user.click(alternarParaEscuro)

    expect(pagina).toHaveAttribute('data-theme', 'escuro')
    const alternarParaClaro = screen.getByRole('button', { name: /ativar modo claro/i })
    await waitFor(() => {
      expect(window.localStorage.getItem('compasso.public-page.theme')).toBe('escuro')
    })

    await user.click(alternarParaClaro)

    expect(pagina).toHaveAttribute('data-theme', 'claro')
    await waitFor(() => {
      expect(window.localStorage.getItem('compasso.public-page.theme')).toBe('claro')
    })
  })

  it('restaura o tema noturno salvo ao carregar a página', async () => {
    window.localStorage.setItem('compasso.public-page.theme', 'escuro')
    mockPublicPageFetch()

    renderAt('/p/maria-silva')
    await screen.findByRole('heading', { name: /aulas de música/i })

    expect(document.querySelector('.public-page')).toHaveAttribute('data-theme', 'escuro')
    expect(screen.getByRole('button', { name: /ativar modo claro/i })).toBeInTheDocument()
  })

  it('mostra o botão de voltar ao topo após rolar e aciona o scroll suave', async () => {
    const user = userEvent.setup()
    const scrollTo = vi.fn()
    vi.stubGlobal('scrollTo', scrollTo)
    mockPublicPageFetch()

    renderAt('/p/maria-silva')
    await screen.findByRole('heading', { name: /aulas de música/i })

    expect(screen.queryByRole('button', { name: /voltar ao início/i })).not.toBeInTheDocument()

    document.documentElement.scrollTop = 400
    fireEvent.scroll(window)

    const voltarAoTopo = await screen.findByRole('button', { name: /voltar ao início/i })
    expect(voltarAoTopo).toHaveAttribute('title', 'Voltar ao início')
    await user.click(voltarAoTopo)

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })

    document.documentElement.scrollTop = 0
    fireEvent.scroll(window)

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /voltar ao início/i })).not.toBeInTheDocument()
    })
  })

  it('monta a estrutura do VLibras desde o topo e não falha sem window.VLibras', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockPublicPageFetch()

    renderAt('/p/maria-silva')

    // A estrutura oficial deve existir já na montagem, antes mesmo do carregamento dos dados.
    const container = document.querySelector('.public-page [vw="true"]')
    expect(container).toBeInTheDocument()
    expect(container?.querySelector('[vw-access-button]')).toBeInTheDocument()
    expect(container?.querySelector('[vw-plugin-wrapper]')).toBeInTheDocument()

    expect(await screen.findByRole('heading', { name: /aulas de música/i })).toBeInTheDocument()
    expect((window as unknown as { VLibras?: unknown }).VLibras).toBeUndefined()
    expect(consoleError).not.toHaveBeenCalled()

    consoleError.mockRestore()
  })

  it('não monta o VLibras fora da página pública', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })

    renderAt('/login')

    await waitFor(() => {
      expect(document.querySelector('[vw="true"]')).not.toBeInTheDocument()
    })
  })
})
