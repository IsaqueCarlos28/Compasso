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

const PAGE_COM_UM_ALUNO = {
  ...EMPTY_PAGE,
  content: [{ id: 'a1' }],
  totalElements: 1,
  totalPages: 1,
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

type CenarioAulas = 'existem' | 'nao-existem' | 'falha'

interface StubOptions {
  aulas: CenarioAulas
  alunosComRegistro?: boolean
  modalidadesComRegistro?: boolean
  publicProfile?: 'publicado' | 'nao-publicado' | 'falha'
  autenticado?: boolean
}

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubApi({
  aulas,
  alunosComRegistro = true,
  modalidadesComRegistro = true,
  publicProfile = 'publicado',
  autenticado = true,
}: StubOptions) {
  const chamadas: string[] = []

  const fetchMock = vi.fn().mockImplementation((input: string | URL | Request) => {
    const url = String(input)
    chamadas.push(url)

    if (url.includes('/auth/me')) {
      if (!autenticado) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ title: 'Não autenticado', status: 401, code: 'UNAUTHORIZED' }),
            { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
          ),
        )
      }
      return Promise.resolve(json(AUTH_USER))
    }
    if (url.includes('/cobrancas/resumo')) return Promise.resolve(json(RESUMO))
    if (url.includes('/publico/perfil')) {
      if (publicProfile === 'falha') {
        return Promise.resolve(
          new Response(
            JSON.stringify({ title: 'Erro interno', status: 500, code: 'INTERNAL_ERROR' }),
            { status: 500, headers: { 'Content-Type': 'application/problem+json' } },
          ),
        )
      }
      return Promise.resolve(
        json({ ...PUBLIC_PROFILE, publicado: publicProfile === 'publicado' }),
      )
    }
    if (url.includes('/publico/indicadores')) return Promise.resolve(json(INDICADORES))
    if (url.includes('/professor/modalidades')) {
      return Promise.resolve(json(modalidadesComRegistro ? [{ id: 'm1' }] : []))
    }
    if (url.includes('/professor')) return Promise.resolve(json(PROFILE))
    if (url.includes('/aulas/existencia')) {
      if (aulas === 'falha') {
        return Promise.resolve(
          new Response(
            JSON.stringify({ title: 'Erro interno', status: 500, code: 'INTERNAL_ERROR' }),
            { status: 500, headers: { 'Content-Type': 'application/problem+json' } },
          ),
        )
      }
      return Promise.resolve(json({ existe: aulas === 'existem' }))
    }
    if (url.includes('/alunos')) {
      return Promise.resolve(json(alunosComRegistro ? PAGE_COM_UM_ALUNO : EMPTY_PAGE))
    }
    return Promise.resolve(new Response(null, { status: 404 }))
  })

  vi.stubGlobal('fetch', fetchMock)
  return { chamadas }
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<App router={router} />)
}

describe('AppHomePage — onboarding de aulas', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('consulta a existência de aulas sem enviar janela de datas incompatível', async () => {
    const { chamadas } = stubApi({ aulas: 'existem' })
    renderAt('/app')

    await screen.findByText('Você já cadastrou aulas na agenda.')

    const chamadasAulas = chamadas.filter((url) => url.includes('/aulas'))
    expect(chamadasAulas).toContainEqual(expect.stringContaining('/aulas/existencia'))
    for (const url of chamadasAulas) {
      expect(url).not.toMatch(/[?&](inicio|fim)=/)
    }
  })

  it('reconhece aulas existentes sem depender da semana corrente', async () => {
    stubApi({ aulas: 'existem' })
    renderAt('/app')

    // A existência é independente de data: o passo fica concluído sem consultar a semana.
    expect(await screen.findByText('Você já cadastrou aulas na agenda.')).toBeInTheDocument()
    expect(await screen.findByText('3/3 etapas concluídas.')).toBeInTheDocument()
  })

  it('mantém o passo pendente quando não há nenhuma aula cadastrada', async () => {
    stubApi({ aulas: 'nao-existem' })
    renderAt('/app')

    expect(
      await screen.findByText('Com modalidade e aluno com contratação ativa, agende a primeira aula.'),
    ).toBeInTheDocument()
    expect(await screen.findByText('2/3 etapas concluídas.')).toBeInTheDocument()
    expect(screen.queryByText('Você já cadastrou aulas na agenda.')).not.toBeInTheDocument()
  })

  it('não confunde falha HTTP com ausência de aulas', async () => {
    stubApi({ aulas: 'falha' })
    renderAt('/app')

    expect(await screen.findByText('Não foi possível verificar as aulas.')).toBeInTheDocument()
    expect(screen.queryByText(/agende a primeira aula/)).not.toBeInTheDocument()
    expect(screen.queryByText('Você já cadastrou aulas na agenda.')).not.toBeInTheDocument()
    // Demais passos continuam contabilizados; a falha não vira "0 aulas".
    expect(await screen.findByText('2/3 etapas concluídas.')).toBeInTheDocument()
  })

  it('recarregar a página mantém o passo concluído quando já existem aulas', async () => {
    stubApi({ aulas: 'existem' })
    const primeiraMontagem = renderAt('/app')
    expect(await screen.findByText('3/3 etapas concluídas.')).toBeInTheDocument()
    primeiraMontagem.unmount()

    renderAt('/app')
    expect(await screen.findByText('3/3 etapas concluídas.')).toBeInTheDocument()
    expect(screen.queryByText(/agende a primeira aula/)).not.toBeInTheDocument()
  })

  it('exibe a prévia financeira a partir de distribuicaoVencimento', async () => {
    stubApi({ aulas: 'existem' })
    renderAt('/app')

    const termo = await screen.findByText('Cobranças em atraso')
    expect(termo.parentElement?.querySelector('dd')?.textContent).toBe('3')
    expect(screen.queryByText(/unexpected application error/i)).not.toBeInTheDocument()
  })

  it('carrega a prévia da página pública pela rota real /publico/perfil', async () => {
    const { chamadas } = stubApi({ aulas: 'existem' })
    renderAt('/app')

    expect(await screen.findByText('Publicada')).toBeInTheDocument()
    expect(screen.getByText(/\/p\/maria-silva/)).toBeInTheDocument()
    expect(chamadas).toContainEqual(expect.stringContaining('/publico/perfil'))
    expect(chamadas).not.toContainEqual(expect.stringContaining('/professor/pagina-publica'))
  })

  it('exibe "Não publicada" quando o perfil existe sem publicação', async () => {
    stubApi({ aulas: 'existem', publicProfile: 'nao-publicado' })
    renderAt('/app')

    expect(await screen.findByText('Não publicada')).toBeInTheDocument()
  })

  it('exibe erro quando a consulta do perfil público falha', async () => {
    stubApi({ aulas: 'existem', publicProfile: 'falha' })
    renderAt('/app')

    expect(
      await screen.findByText('Não foi possível carregar a prévia da página pública.'),
    ).toBeInTheDocument()
  })

  it('não consulta o perfil público sem sessão autenticada', async () => {
    const { chamadas } = stubApi({ aulas: 'existem', autenticado: false })
    renderAt('/app')

    expect(await screen.findByRole('heading', { name: /entrar/i, level: 1 })).toBeInTheDocument()
    expect(chamadas).not.toContainEqual(expect.stringContaining('/publico/perfil'))
  })
})
