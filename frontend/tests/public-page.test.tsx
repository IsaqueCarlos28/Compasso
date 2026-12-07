import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'
import { PUBLIC_PAGE_DRAFT_PREFIX, PUBLIC_PAGE_DRAFT_VERSION, type PublicPageDraftData } from '../src/pages/public-page/publicPageDraft'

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
      formatosPublicos: ['PARTICULAR'],
      descricao: 'Aulas individuais',
      valorReferencia: 120,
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
      formatosPublicos: ['PARTICULAR'],
      descricao: null,
      valorReferencia: 120,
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

function mockPublicPageFetch(overrides: Record<string, unknown> = {}) {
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

function draftPara(ownerId: string, titulo: string): PublicPageDraftData {
  return {
    version: PUBLIC_PAGE_DRAFT_VERSION,
    ownerId,
    savedAt: '2026-12-01T10:00:00Z',
    editor: {
      slug: 'maria-silva',
      titulo,
      apresentacao: 'Rascunho de apresentação',
      whatsappNumero: '5511999990000',
      whatsappMensagem: 'Olá',
      mostrarValores: true,
      emailContato: 'contato@exemplo.test',
      telefoneContato: '',
      instagramUrl: '',
      modalidades: [
        {
          key: 'mod-1',
          nome: 'Piano do rascunho',
          descricao: 'Descrição do rascunho',
          valorReferencia: '180,00',
          formatosPublicos: ['PARTICULAR', 'GRUPO'],
          duracaoMinutos: '50',
          publicada: true,
        },
      ],
    },
  }
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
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
    expect(screen.getByText(/\/p\/maria-silva/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /pré-visualizar/i }))
    expect(await screen.findByRole('heading', { name: /prévia da página pública/i })).toBeInTheDocument()
    expect(screen.getByText(/nada é publicado até você/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Aulas de Música' })).toBeInTheDocument()
    expect(
      calls.some((c) => c.url.endsWith('/publico/perfil/publicacao')),
    ).toBe(false)

    await user.click(screen.getByRole('button', { name: /voltar a editar/i }))
    expect(await screen.findByDisplayValue('maria-silva')).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/título/i))
    await user.type(screen.getByLabelText(/título/i), 'Novo título')
    await user.click(screen.getByRole('button', { name: /pré-visualizar/i }))
    expect(await screen.findByRole('heading', { name: 'Novo título' })).toBeInTheDocument()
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
      expect(await screen.findByText(`O final "${expected}" é usado pelo Compasso. Escolha outro.`)).toBeInTheDocument()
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

describe('Public page preview', () => {
  it('reflects the local draft with the same renderer and does not write before confirmation', async () => {
    const calls: Array<{ url: string; method: string }> = []
    window.localStorage.setItem(
      `${PUBLIC_PAGE_DRAFT_PREFIX}${AUTH_USER.id}`,
      JSON.stringify(draftPara(AUTH_USER.id, 'Título do rascunho')),
    )
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      calls.push({ url, method })
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil/publicacao') && method === 'POST') return new Response(JSON.stringify(PUBLIC_PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica/previa')

    expect(await screen.findByRole('heading', { name: 'Título do rascunho' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { name: 'Piano do rascunho' })).toHaveLength(2)
    expect(screen.getByText('Aula particular')).toBeInTheDocument()
    expect(screen.getByText('Aula em grupo')).toBeInTheDocument()
    expect(calls.some((c) => c.url.endsWith('/publico/perfil/publicacao'))).toBe(false)

    await userEvent.setup().click(screen.getByRole('button', { name: /^publicar$/i }))
    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/publico/perfil/publicacao') && c.method === 'POST')).toBe(true)
    })
  })

  it('não publica rascunho com valor ou duração inválidos', async () => {
    const calls: Array<{ url: string; method: string }> = []
    const draft = draftPara(AUTH_USER.id, 'Rascunho inválido')
    draft.editor.modalidades[0]!.valorReferencia = 'abc'
    window.localStorage.setItem(
      `${PUBLIC_PAGE_DRAFT_PREFIX}${AUTH_USER.id}`,
      JSON.stringify(draft),
    )
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      calls.push({ url, method })
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/publico/perfil/publicacao') && method === 'POST') return new Response(JSON.stringify(PUBLIC_PROFILE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica/previa')
    await screen.findByRole('heading', { name: 'Rascunho inválido' })
    await userEvent.setup().click(screen.getByRole('button', { name: /^publicar$/i }))

    expect(await screen.findByText(/corrija os valores ou durações inválidos/i)).toBeInTheDocument()
    expect(calls.some((c) => c.url.endsWith('/publico/perfil/publicacao'))).toBe(false)
  })
})

describe('Preview fidelity', () => {
  function estrutura(mainId: string) {
    const main = document.getElementById(mainId)
    if (!main) return null
    return {
      secoes: Array.from(main.querySelectorAll('section')).map((s) => s.id),
      titulos: Array.from(main.querySelectorAll('h1, h2, h3')).map((h) => h.textContent?.trim()),
    }
  }

  it('renderiza a mesma composição na página publicada e na prévia', async () => {
    mockPublicPageFetch({
      emailContato: 'contato@exemplo.test',
      modalidades: [
        { id: '1', nome: 'Violão', formatosPublicos: ['PARTICULAR'], descricao: 'Aulas', valorReferencia: 120, duracaoMinutos: 60, publicada: true },
      ],
    })

    renderAt('/p/maria-silva')
    await screen.findByRole('heading', { name: /aulas de música/i })
    const publicada = estrutura('conteudo-principal')
    cleanup()

    window.localStorage.setItem(
      `${PUBLIC_PAGE_DRAFT_PREFIX}${AUTH_USER.id}`,
      JSON.stringify({
        ...draftPara(AUTH_USER.id, 'Aulas de Música'),
        editor: {
          ...draftPara(AUTH_USER.id, 'Aulas de Música').editor,
          apresentacao: 'Olá',
          emailContato: 'contato@exemplo.test',
          modalidades: [
            { key: '1', id: '1', nome: 'Violão', descricao: 'Aulas', valorReferencia: '120', formatosPublicos: ['PARTICULAR'], duracaoMinutos: '60', publicada: true },
          ],
        },
      }),
    )
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify(AUTH_USER), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/professor') && method === 'GET') return new Response(JSON.stringify(PROFESSOR), { status: 200, headers: { 'Content-Type': 'application/json' } })
      return new Response(null, { status: 404 })
    })

    renderAt('/app/pagina-publica/previa')
    await screen.findByRole('heading', { name: 'Aulas de Música' })
    const previa = estrutura('previa-conteudo')

    expect(previa).not.toBeNull()
    expect(previa).toEqual(publicada)
  })
})

describe('Public page by slug', () => {
  it('renders public page and registers visit', async () => {
    const calls: string[] = []
    mockFetch((url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      calls.push(`${method} ${url}`)
      if (url.endsWith('/publico/maria-silva') && method === 'GET') {
        return new Response(JSON.stringify(PUBLIC_PAGE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.includes('/eventos') && method === 'POST') return new Response(null, { status: 204 })
      if (url.endsWith('/auth/me')) return new Response(null, { status: 401 })
      return new Response(null, { status: 404 })
    })

    renderAt('/p/maria-silva')
    expect(await screen.findByRole('heading', { name: /aulas de música/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /falar no whatsapp/i })).toHaveAttribute('href', expect.stringContaining('wa.me/5511999990000'))
    expect(screen.getByText('Aula particular · 60 min')).toBeInTheDocument()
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
        return new Response(JSON.stringify(PUBLIC_PAGE), { status: 200, headers: { 'Content-Type': 'application/json' } })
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
    mockPublicPageFetch({
      mostrarValores: false,
      emailContato: 'contato@exemplo.test',
      instagramUrl: 'https://instagram.com/exemplo',
      whatsappNumero: null,
      whatsappMensagem: null,
    })

    renderAt('/p/maria-silva')

    expect(await screen.findByRole('heading', { name: /aulas de música/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /conteúdos/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Violão' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /modalidades/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /aula particular/i })).toBeInTheDocument()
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

  it('keeps the about section safe when there is no contact channel', async () => {
    mockPublicPageFetch({
      modalidades: [],
      mostrarValores: false,
      emailContato: null,
      telefoneContato: null,
      instagramUrl: null,
      whatsappNumero: null,
      whatsappMensagem: null,
    })

    renderAt('/p/maria-silva')

    expect(await screen.findByRole('heading', { name: /aulas de música/i })).toBeInTheDocument()
    expect(screen.getByText('Maria Silva')).toBeInTheDocument()
    expect(screen.getByText(/contato não informado/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /whatsapp/i })).not.toBeInTheDocument()
  })

  it('alterna entre modo claro e noturno pelo tema global e persiste a escolha', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem('compasso-theme', 'claro')
    mockPublicPageFetch()

    renderAt('/p/maria-silva')
    await screen.findByRole('heading', { name: /aulas de música/i })

    expect(document.documentElement).toHaveAttribute('data-theme', 'claro')

    const alternarParaEscuro = screen.getByRole('button', { name: /ativar tema escuro/i })
    expect(alternarParaEscuro).toHaveAttribute('title', 'Ativar tema escuro')
    await user.click(alternarParaEscuro)

    expect(document.documentElement).toHaveAttribute('data-theme', 'escuro')
    await waitFor(() => {
      expect(window.localStorage.getItem('compasso-theme')).toBe('escuro')
    })

    await user.click(screen.getByRole('button', { name: /ativar tema claro/i }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'claro')
    await waitFor(() => {
      expect(window.localStorage.getItem('compasso-theme')).toBe('claro')
    })
  })

  it('usa a preferência do sistema quando não há tema salvo', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    mockPublicPageFetch()

    renderAt('/p/maria-silva')
    await screen.findByRole('heading', { name: /aulas de música/i })

    expect(document.documentElement).toHaveAttribute('data-theme', 'escuro')
    expect(screen.getByRole('button', { name: /ativar tema claro/i })).toBeInTheDocument()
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

  it('respeita prefers-reduced-motion no botão de voltar ao topo', async () => {
    const user = userEvent.setup()
    const scrollTo = vi.fn()
    vi.stubGlobal('scrollTo', scrollTo)
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    mockPublicPageFetch()

    renderAt('/p/maria-silva')
    await screen.findByRole('heading', { name: /aulas de música/i })

    document.documentElement.scrollTop = 400
    fireEvent.scroll(window)
    await user.click(await screen.findByRole('button', { name: /voltar ao início/i }))

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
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
