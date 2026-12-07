import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import * as agendaApi from '../src/features/agenda/services/agendaApi'

vi.mock('../src/features/agenda/services/agendaApi')
const mockedApi = vi.mocked(agendaApi)

const AULA_1 = {
  id: 'aula-1', alunoId: 'aluno-1', planoId: 'plano-1', modalidadeId: 'mod-1', modalidadeNome: 'Violão',
  inicioEm: '2026-11-23T09:00:00-03:00', fimEm: '2026-11-23T10:00:00-03:00',
  status: 'AGENDADA' as const, observacoes: null,
}
const AULA_2 = {
  id: 'aula-2', alunoId: 'aluno-2', planoId: 'plano-2', modalidadeId: 'mod-2', modalidadeNome: 'Piano',
  inicioEm: '2026-11-23T11:00:00-03:00', fimEm: '2026-11-23T12:00:00-03:00',
  status: 'DADA' as const, observacoes: null,
}

function page<T>(content: T[], opts: Partial<{ page: number; size: number; totalElements: number; totalPages: number; first: boolean; last: boolean }> = {}) {
  const p = opts.page ?? 0
  const totalPages = opts.totalPages ?? 1
  return {
    content,
    page: p,
    size: opts.size ?? 20,
    totalElements: opts.totalElements ?? content.length,
    totalPages,
    first: opts.first ?? p === 0,
    last: opts.last ?? p >= totalPages - 1,
  }
}

function mockMatchMedia(matches: boolean) {
  const mql = { matches, media: '(min-width: 768px)', onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() } as unknown as MediaQueryList
  vi.stubGlobal('matchMedia', vi.fn().mockImplementation(() => mql))
}

function renderAgenda(props: Partial<Parameters<typeof AgendaPage>[0]> = {}) {
  return render(<AgendaPage initialDate="2026-11-23" today="2026-11-23" initialView="day" {...props} />)
}

beforeEach(() => {
  mockMatchMedia(true)
  mockedApi.listAulas.mockResolvedValue(page([AULA_1, AULA_2]))
  mockedApi.listAlunosResumo.mockResolvedValue([
    { id: 'aluno-1', nome: 'Aluno Um' },
    { id: 'aluno-2', nome: 'Aluno Dois' },
  ])
  mockedApi.listAlunos.mockResolvedValue(page([]))
  mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }, { id: 'mod-2', nome: 'Piano' }])
  mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Um' })
  mockedApi.getAula.mockResolvedValue(AULA_1)
  mockedApi.getIndicadoresPublicos.mockResolvedValue({ totalVisitas: 0, totalCliques: 0, taxaConversao: 0 })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('Agenda G2.4 - filtros, paginação, ordenação e erros', () => {
  it('busca aluno por nome, permite selecionar ativo/inativo e envia alunoId', async () => {
    const user = userEvent.setup()
    mockedApi.listAlunos.mockImplementation(async (params) => {
      if (params?.ativo === true) return page([{ id: 'aluno-a', nome: 'Ana Ativa', ativo: true }])
      if (params?.ativo === false) return page([{ id: 'aluno-i', nome: 'Ana Inativa', ativo: false }])
      return page([])
    })
    renderAgenda()
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalled())
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('button', { name: /Ana Ativa/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ana Inativa/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ana Inativa/ }))
    await waitFor(() =>
      expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ alunoId: 'aluno-i', page: 0 })),
    )
    expect(screen.getByText(/Aluno selecionado:/)).toBeInTheDocument()
  })

  it('carrega mais resultados de alunos quando há paginação e não limita a 100 no init', async () => {
    const user = userEvent.setup()
    mockedApi.listAlunos.mockImplementation(async (params) => {
      if (params?.ativo === true && params?.page === 0) return page([{ id: 'a1', nome: 'Aluno 1', ativo: true }], { page: 0, last: false, totalPages: 2 })
      if (params?.ativo === true && params?.page === 1) return page([{ id: 'a2', nome: 'Aluno 2', ativo: true }], { page: 1, last: true, totalPages: 2 })
      if (params?.ativo === false) return page([], { last: true })
      return page([])
    })
    renderAgenda()
    expect(mockedApi.listAlunos).not.toHaveBeenCalled() // no bulk load on init
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Aluno')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('button', { name: /Aluno 1/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Carregar mais alunos' }))
    expect(await screen.findByRole('button', { name: /Aluno 2/ })).toBeInTheDocument()
  })

  it('mostra nenhum resultado, erro e retry na busca de alunos sem mascarar como vazio', async () => {
    const user = userEvent.setup()
    mockedApi.listAlunos
      .mockRejectedValueOnce(Object.assign(new Error('falha'), { status: 500 }))
      .mockRejectedValueOnce(Object.assign(new Error('falha'), { status: 500 }))
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(page([]))
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Xyz')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText('Erro ao carregar filtro de alunos')).toBeInTheDocument()
    expect(screen.queryByText('Nenhum aluno encontrado para a busca informada.')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Nenhum aluno encontrado para a busca informada.')).toBeInTheDocument()
  })

    it('remove filtro de aluno e reinicia página', async () => {
    const user = userEvent.setup()
    mockedApi.listAlunos.mockImplementation(async (params) => {
      if (params?.ativo === true) return page([{ id: 'aluno-1', nome: 'Aluno Um', ativo: true }])
      return page([])
    })
    mockedApi.listAulas.mockImplementation(async (params: { size?: number; page?: number; sort?: string; alunoId?: string; status?: string }) => {
      if (params?.size === 100) return page([AULA_1], { page: 0, totalPages: 1, totalElements: 1, first: true, last: true })
      if (params?.page === 1) return page([{ ...AULA_1, id: 'aula-2' }], { page: 1, totalPages: 2, totalElements: 21, first: false, last: true })
      if (params?.alunoId) return page([AULA_1], { page: 0, totalPages: 1, totalElements: 1, first: true, last: true })
      return page([AULA_1], { page: 0, totalPages: 2, totalElements: 21, last: false })
    })
    renderAgenda()
    await waitFor(() => expect(screen.getByText(/Página 1 de 2/)).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Próxima' }))
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalledWith(expect.objectContaining({ page: 1, size: 20 })))
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Aluno')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    await user.click(await screen.findByRole('button', { name: /Aluno Um\s*Ativo/i }))
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalledWith(expect.objectContaining({ alunoId: 'aluno-1', page: 0, size: 20 })))
    await user.click(screen.getByRole('button', { name: 'Remover filtro' }))
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalledWith(expect.objectContaining({ alunoId: undefined, page: 0, size: 20 })))
  })

  it('filtra por status AGENDADA/DADA/FALTA e remove filtro', async () => {
    const user = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalled())
    await user.selectOptions(screen.getByLabelText('Status'), 'DADA')
    await waitFor(() =>
      expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'DADA', page: 0 })),
    )
    await user.selectOptions(screen.getByLabelText('Status'), '')
    await waitFor(() =>
      expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ status: undefined })),
    )
  })

  it('ordena por campo suportado e reinicia página ao mudar ordenação', async () => {
    const user = userEvent.setup()
    mockedApi.listAulas.mockResolvedValue(page([AULA_1], { page: 0, totalPages: 2, totalElements: 21, last: false }))
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Um').length).toBeGreaterThanOrEqual(1))
    await user.click(screen.getByRole('button', { name: 'Próxima' }))
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 })))
    mockedApi.listAulas.mockResolvedValue(page([AULA_1]))
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'status,desc')
    await waitFor(() =>
      expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'status,desc', page: 0 })),
    )
  })

  it('exibe paginação vazia corretamente', async () => {
    mockedApi.listAulas.mockResolvedValue(page([], { page: 0, totalPages: 0, totalElements: 0, first: true, last: true }))
    renderAgenda()
    await waitFor(() => expect(screen.getByText(/0 aulas/)).toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Primeira' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Última' })).toBeDisabled()
  })

  it('mostra erro 422/429/5xx/rede na carga da agenda', async () => {
    mockedApi.listAulas.mockRejectedValueOnce(Object.assign(new Error('rate'), { status: 429, problem: { detail: 'Aguarde' }, retryAfterSeconds: 30 }))
    const { unmount } = renderAgenda()
    expect(await screen.findByText('Muitas tentativas')).toBeInTheDocument()
    unmount()
    cleanup()

    mockedApi.listAulas.mockRejectedValueOnce(Object.assign(new Error('inv'), { status: 422, problem: { detail: 'Filtro inválido' } }))
    const r2 = render(<AgendaPage initialDate="2026-11-24" today="2026-11-23" initialView="day" />)
    expect(await r2.findByText('Não foi possível carregar a agenda')).toBeInTheDocument()
    r2.unmount(); cleanup()

    mockedApi.listAulas.mockRejectedValueOnce(Object.assign(new Error('srv'), { status: 500 }))
    const r3 = render(<AgendaPage initialDate="2026-11-25" today="2026-11-23" initialView="day" />)
    expect(await r3.findByText('Serviço indisponível')).toBeInTheDocument()
    r3.unmount(); cleanup()

    mockedApi.listAulas.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const r4 = render(<AgendaPage initialDate="2026-11-26" today="2026-11-23" initialView="day" />)
    expect(await r4.findByText('Falha de conexão')).toBeInTheDocument()
    r4.unmount()
  })
})
describe('Agenda G2.4 follow-up - lookups e filtro alunos', () => {
  it('não mascara falha de rede/401/403/5xx no lookup como ausência de aluno', async () => {
    mockedApi.listAulas.mockResolvedValue(page([AULA_1]))
    mockedApi.listAlunosResumo.mockRejectedValueOnce(Object.assign(new Error('rede'), { status: 0 }))
    mockedApi.getAlunoNome.mockRejectedValueOnce(Object.assign(new Error('rede'), { status: 0 }))
    renderAgenda()
    expect(await screen.findByText('Alguns dados auxiliares não puderam ser atualizados')).toBeInTheDocument()
  })

  it('trata 404 de aluno como ausência contratual sem lookupError', async () => {
    mockedApi.listAulas.mockResolvedValue(page([AULA_1]))
    mockedApi.listAlunosResumo.mockResolvedValue([])
    mockedApi.getAlunoNome.mockReset()
    mockedApi.getAlunoNome.mockResolvedValue(null) // ausência contratual (agendaApi normaliza 404->null)
    renderAgenda()
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalled())
    await waitFor(() => expect(screen.queryByText('Carregando aulas da agenda...')).not.toBeInTheDocument())
    // 404 é ausência contratual: não deve ser tratado como falha de dependência.
    expect(screen.queryByText('Alguns dados auxiliares não puderam ser atualizados')).not.toBeInTheDocument()
    expect(screen.queryByText('Erro ao carregar agenda')).not.toBeInTheDocument()
  })

  it('propaga falha real ao abrir detalhe quando lookup de aluno falha', async () => {
    const user = userEvent.setup()
    const aulaDesconhecida = { ...AULA_1, alunoId: 'aluno-x' }
    mockedApi.listAulas.mockResolvedValue(page([aulaDesconhecida]))
    mockedApi.listAlunosResumo.mockResolvedValue([]) // aluno-x ausente do cache
        // Carga inicial: ausência contratual (404->null) não é falha; detalhe: falha real deve propagar.
    // Com T4.1 há duas consultas (calendário + lista), então a carga inicial pode resolver lookup 2x.
    mockedApi.getAlunoNome
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(Object.assign(new Error('srv'), { status: 500 }))
    mockedApi.getAula.mockResolvedValue(aulaDesconhecida)
    renderAgenda()
    await waitFor(() => expect(screen.queryByText('Carregando aulas da agenda...')).not.toBeInTheDocument())
    expect(screen.queryByText('Alguns dados auxiliares não puderam ser atualizados')).not.toBeInTheDocument()
    const detailBtn = await screen.findByRole('button', { name: /Abrir detalhes/i })
    await user.click(detailBtn)
    expect(await screen.findByRole('heading', { name: 'Detalhes da aula' })).toBeInTheDocument()
    expect(await screen.findByText('Serviço indisponível')).toBeInTheDocument()
  })

  it('ignora respostas antigas de busca de alunos fora de ordem', async () => {
    const user = userEvent.setup()
    const resolvers: Record<string, (v: Awaited<ReturnType<typeof mockedApi.listAlunos>>) => void> = {}
    mockedApi.listAlunos.mockImplementation((params?: { nome?: string; ativo?: boolean; page?: number }) => {
      const key = `${params?.nome}:${params?.ativo}:${params?.page}`
      if (params?.nome === 'Antigo' && params?.ativo === true) return new Promise((r) => { resolvers[key] = r })
      if (params?.nome === 'Novo' && params?.ativo === true) return new Promise((r) => { resolvers[key] = r })
      return Promise.resolve(page([]))
    })
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Antigo')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    await waitFor(() => expect(resolvers['Antigo:true:0']).toBeDefined())
    await user.clear(screen.getByLabelText('Filtrar por aluno'))
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Novo')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    await waitFor(() => expect(resolvers['Novo:true:0']).toBeDefined())
    resolvers['Novo:true:0']!(page([{ id: 'novo', nome: 'Aluno Novo', ativo: true }]))
    expect(await screen.findByRole('button', { name: /Aluno Novo/ })).toBeInTheDocument()
    resolvers['Antigo:true:0']!(page([{ id: 'antigo', nome: 'Aluno Antigo', ativo: true }]))
    await waitFor(() => expect(screen.queryByRole('button', { name: /Aluno Antigo/ })).not.toBeInTheDocument())
  })
})

describe('Agenda G2.4 follow-up final - debounce/invalidação busca aluno', () => {
  it('ao digitar novo termo, resultados anteriores deixam de ser selecionáveis imediatamente', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockedApi.listAlunos.mockImplementation(async (params?: { nome?: string; ativo?: boolean; page?: number }) => {
      if (params?.nome === 'Ana' && params?.ativo === true) return page([{ id: 'ana-1', nome: 'Ana Silva', ativo: true }])
      if (params?.nome === 'Ana' && params?.ativo === false) return page([])
      if (params?.nome === 'Carlos' && params?.ativo === true) return page([{ id: 'carlos-1', nome: 'Carlos Souza', ativo: true }])
      if (params?.nome === 'Carlos' && params?.ativo === false) return page([])
      return page([])
    })
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('button', { name: /Ana Silva/ })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Filtrar por aluno'))
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Carlos')
    expect(screen.queryByRole('button', { name: /Ana Silva/ })).not.toBeInTheDocument()
  })

  it('durante 350ms de debounce não permite selecionar resultado antigo', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockedApi.listAlunos.mockImplementation(async (params?: { nome?: string; ativo?: boolean; page?: number }) => {
      if (params?.nome === 'Ana' && params?.ativo === true) return page([{ id: 'ana-1', nome: 'Ana Silva', ativo: true }])
      if (params?.ativo === false) return page([])
      return page([])
    })
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('button', { name: /Ana Silva/ })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Filtrar por aluno'))
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Car')
    expect(screen.queryByRole('button', { name: /Ana Silva/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Carregar mais alunos/ })).not.toBeInTheDocument()
  })

  it('durante debounce não permite carregar mais resultados da pesquisa anterior', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockedApi.listAlunos.mockImplementation(async (params?: { nome?: string; ativo?: boolean; page?: number }) => {
      if (params?.nome === 'Ana' && params?.ativo === true) {
        return page([{ id: 'ana-1', nome: 'Ana Silva', ativo: true }], { page: 0, last: false, totalPages: 2 })
      }
      if (params?.ativo === false) return page([], { last: true })
      return page([])
    })
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('button', { name: 'Carregar mais alunos' })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Filtrar por aluno'))
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Carlos')
    expect(screen.queryByRole('button', { name: 'Carregar mais alunos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Ana Silva/ })).not.toBeInTheDocument()
  })

  it('após concluir nova busca, somente resultados do novo termo ficam disponíveis', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockedApi.listAlunos.mockImplementation(async (params?: { nome?: string; ativo?: boolean; page?: number }) => {
      if (params?.nome === 'Ana' && params?.ativo === true) return page([{ id: 'ana-1', nome: 'Ana Silva', ativo: true }])
      if (params?.nome === 'Carlos' && params?.ativo === true) return page([{ id: 'carlos-1', nome: 'Carlos Souza', ativo: true }])
      if (params?.ativo === false) return page([])
      return page([])
    })
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('button', { name: /Ana Silva/ })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Filtrar por aluno'))
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Carlos')
    await act(async () => { await vi.advanceTimersByTimeAsync(350) })
    expect(await screen.findByRole('button', { name: /Carlos Souza/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Ana Silva/ })).not.toBeInTheDocument()
  })

  it('resposta atrasada da busca anterior não sobrescreve resultados novos', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const resolvers: Record<string, (v: Awaited<ReturnType<typeof mockedApi.listAlunos>>) => void> = {}
    mockedApi.listAlunos.mockImplementation((params?: { nome?: string; ativo?: boolean; page?: number }) => {
      const key = `${params?.nome}:${params?.ativo}:${params?.page}`
      if (params?.nome === 'Ana' && params?.ativo === true) return new Promise((r) => { resolvers[key] = r })
      if (params?.nome === 'Carlos' && params?.ativo === true) return new Promise((r) => { resolvers[key] = r })
      return Promise.resolve(page([]))
    })
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    await waitFor(() => expect(resolvers['Ana:true:0']).toBeDefined())

    await user.clear(screen.getByLabelText('Filtrar por aluno'))
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Carlos')
    await act(async () => { await vi.advanceTimersByTimeAsync(350) })
    await waitFor(() => expect(resolvers['Carlos:true:0']).toBeDefined())

    resolvers['Carlos:true:0']!(page([{ id: 'carlos-1', nome: 'Carlos Souza', ativo: true }]))
    expect(await screen.findByRole('button', { name: /Carlos Souza/ })).toBeInTheDocument()

    resolvers['Ana:true:0']!(page([{ id: 'ana-1', nome: 'Ana Silva', ativo: true }]))
    await act(async () => { await vi.advanceTimersByTimeAsync(50) })
    expect(screen.queryByRole('button', { name: /Ana Silva/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Carlos Souza/ })).toBeInTheDocument()
  })

  it('Buscar/Enter executa imediatamente e não duplica com debounce', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockedApi.listAlunos.mockImplementation(async (params?: { nome?: string; ativo?: boolean; page?: number }) => {
      if (params?.nome === 'Ana' && params?.ativo === true) return page([{ id: 'ana-1', nome: 'Ana Silva', ativo: true }])
      if (params?.nome === 'Bia' && params?.ativo === true) return page([{ id: 'bia-1', nome: 'Bia Lima', ativo: true }])
      if (params?.ativo === false) return page([])
      return page([])
    })
    renderAgenda()

    const input = screen.getByLabelText('Filtrar por aluno')
    await user.type(input, 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('button', { name: /Ana Silva/ })).toBeInTheDocument()
    const callsAfterClick = mockedApi.listAlunos.mock.calls.filter((c: unknown[]) => (c[0] as { nome?: string } | undefined)?.nome === 'Ana').length
    await act(async () => { await vi.advanceTimersByTimeAsync(500) })
    const callsAfterClickWait = mockedApi.listAlunos.mock.calls.filter((c: unknown[]) => (c[0] as { nome?: string } | undefined)?.nome === 'Ana').length
    expect(callsAfterClickWait).toBe(callsAfterClick)

    await user.clear(input)
    await user.type(input, 'Bia')
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('button', { name: /Bia Lima/ })).toBeInTheDocument()
    const callsAfterEnter = mockedApi.listAlunos.mock.calls.filter((c: unknown[]) => (c[0] as { nome?: string } | undefined)?.nome === 'Bia').length
    await act(async () => { await vi.advanceTimersByTimeAsync(500) })
    const callsAfterEnterWait = mockedApi.listAlunos.mock.calls.filter((c: unknown[]) => (c[0] as { nome?: string } | undefined)?.nome === 'Bia').length
    expect(callsAfterEnterWait).toBe(callsAfterEnter)
  })

  it('limpar campo invalida resultados antigos mas preserva filtro de aluno já selecionado', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockedApi.listAlunos.mockImplementation(async (params?: { nome?: string; ativo?: boolean; page?: number }) => {
      if (params?.nome === 'Ana' && params?.ativo === true) return page([{ id: 'ana-1', nome: 'Ana Silva', ativo: true }])
      if (params?.ativo === false) return page([])
      return page([])
    })
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    await user.click(await screen.findByRole('button', { name: /Ana Silva/ }))
    expect(screen.getByText(/Aluno selecionado:/)).toBeInTheDocument()
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ alunoId: 'ana-1' })))

    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Outro')
    await user.clear(screen.getByLabelText('Filtrar por aluno'))
    expect(screen.queryByRole('button', { name: /Ana Silva/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Aluno selecionado:/)).toBeInTheDocument()
    expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ alunoId: 'ana-1' }))
  })

  it('retry continua funcionando após falha da nova busca', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let calls = 0
    mockedApi.listAlunos.mockImplementation(async (params?: { nome?: string; ativo?: boolean; page?: number }) => {
      if (params?.nome === 'Ana') {
        calls += 1
        if (calls <= 2) throw Object.assign(new Error('falha'), { status: 500 })
        if (params?.ativo === true) return page([{ id: 'ana-1', nome: 'Ana Silva', ativo: true }])
        return page([])
      }
      return page([])
    })
    renderAgenda()
    await user.type(screen.getByLabelText('Filtrar por aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText('Erro ao carregar filtro de alunos')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('button', { name: /Ana Silva/ })).toBeInTheDocument()
  })

  it('não dispara busca antes de 350ms e dispara uma vez ao completar debounce', async () => {
    vi.useFakeTimers()
    mockedApi.listAlunos.mockImplementation(async (params?: { nome?: string; ativo?: boolean; page?: number }) => {
      if (params?.nome === 'Joao' && params?.ativo === true) return page([{ id: 'joao-1', nome: 'Joao Lima', ativo: true }])
      if (params?.nome === 'Joao' && params?.ativo === false) return page([])
      return page([])
    })
    renderAgenda()
    await act(async () => {})

    const input = screen.getByLabelText('Filtrar por aluno')
    fireEvent.change(input, { target: { value: 'Joao' } })
    const callsForTerm = () =>
      mockedApi.listAlunos.mock.calls.filter((c: unknown[]) => (c[0] as { nome?: string } | undefined)?.nome === 'Joao')

    expect(callsForTerm()).toHaveLength(0)

    await act(async () => {
      vi.advanceTimersByTime(349)
    })
    expect(callsForTerm()).toHaveLength(0)

    await act(async () => {
      vi.advanceTimersByTime(1)
    })
    await act(async () => {})
    expect(callsForTerm()).toHaveLength(2)
    expect(callsForTerm().every((c: unknown[]) => (c[0] as { nome?: string } | undefined)?.nome === 'Joao')).toBe(true)

    await act(async () => {
      vi.advanceTimersByTime(500)
    })
    expect(callsForTerm()).toHaveLength(2)
  })
})