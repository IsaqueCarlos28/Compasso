import { cleanup, render, screen } from '@testing-library/react'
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
  id: 'p1',
  nome: 'Maria Silva',
  razaoSocial: 'Maria ME',
  cnpj: '12345678000195',
  emailContato: 'c@e.test',
  telefoneContato: null,
  instagramUrl: null,
}

const RESUMO = {
  mes: '2026-12',
  totalRecebido: 1250,
  distribuicaoVencimento: {
    pago: { quantidade: 2, valorTotal: 1250 },
    pendente: { quantidade: 1, valorTotal: 300 },
    emAtraso: { quantidade: 3, valorTotal: 900 },
  },
  quantidadeCobrancasEmAtraso: 3,
}

const EMPTY_PAGE = {
  content: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
}

const PUBLIC_PROFILE = {
  id: 'pub1',
  slug: 'maria-silva',
  titulo: 'Aulas de Música',
  apresentacao: 'Aulas para todos os níveis.',
  whatsappNumero: '5511999990000',
  whatsappMensagem: 'Olá',
  mostrarValores: true,
  publicado: true,
  publicadoEm: null,
  emailContato: 'c@e.test',
  telefoneContato: null,
  instagramUrl: null,
  modalidades: [],
}

const INDICADORES = { totalVisitas: 0, totalCliques: 0, taxaConversao: 0 }

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubApi() {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('/auth/me')) return Promise.resolve(json(AUTH_USER))
      if (url.includes('/cobrancas/resumo')) return Promise.resolve(json(RESUMO))
      if (url.includes('/professor/pagina-publica')) return Promise.resolve(json(PUBLIC_PROFILE))
      if (url.includes('/publico/indicadores')) return Promise.resolve(json(INDICADORES))
      if (url.includes('/professor/modalidades')) return Promise.resolve(json([]))
      if (url.includes('/professor')) return Promise.resolve(json(PROFILE))
      if (url.includes('/alunos') || url.includes('/aulas')) return Promise.resolve(json(EMPTY_PAGE))
      return Promise.resolve(new Response(null, { status: 404 }))
    }),
  )
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<App router={router} />)
}

describe('AppHomePage', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('exibe a prévia financeira a partir de distribuicaoVencimento', async () => {
    stubApi()
    renderAt('/app')

    const termo = await screen.findByText('Cobranças em atraso')
    expect(termo.parentElement?.querySelector('dd')?.textContent).toBe('3')
    expect(screen.queryByText(/unexpected application error/i)).not.toBeInTheDocument()
  })
})
