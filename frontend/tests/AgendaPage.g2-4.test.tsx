import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import * as agendaApi from '../src/features/agenda/services/agendaApi'

vi.mock('../src/features/agenda/services/agendaApi')
const mockedApi = vi.mocked(agendaApi)

const AULA_1 = {
  id: 'aula-1', alunoId: 'aluno-1', modalidadeId: 'mod-1',
  inicioEm: '2026-11-23T09:00:00-03:00', fimEm: '2026-11-23T10:00:00-03:00',
  status: 'AGENDADA' as const, observacoes: null,
}
const AULA_2 = {
  id: 'aula-2', alunoId: 'aluno-2', modalidadeId: 'mod-2',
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
  mockedApi.listAlunos.mockResolvedValue(page([{ id: 'aluno-1', nome: 'Aluno Um' }, { id: 'aluno-2', nome: 'Aluno Dois' }]))
  mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }, { id: 'mod-2', nome: 'Piano' }])
  mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Um' })
  mockedApi.getAula.mockResolvedValue(AULA_1)
  mockedApi.getIndicadoresPublicos.mockResolvedValue({ totalVisitas: 0, totalCliques: 0, taxaConversao: 0 })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('Agenda G2.4 - filtros, paginação, ordenação e erros', () => {
  it('filtra por aluno e envia alunoId na consulta', async () => {
    const user = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Um').length).toBeGreaterThanOrEqual(1))
    await user.selectOptions(screen.getByLabelText('Filtrar por aluno'), 'aluno-1')
    await waitFor(() =>
      expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ alunoId: 'aluno-1', page: 0 })),
    )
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

  it('combina filtros com período e reinicia página ao mudar filtro', async () => {
    const user = userEvent.setup()
    mockedApi.listAulas
      .mockResolvedValueOnce(page([AULA_1], { page: 0, totalPages: 2, totalElements: 21, last: false }))
      .mockResolvedValueOnce(page([AULA_2], { page: 1, totalPages: 2, totalElements: 21, first: false, last: true }))
      .mockResolvedValue(page([AULA_1]))
    renderAgenda()
    await waitFor(() => expect(screen.getByText(/Página 1 de 2/)).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Próxima' }))
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 })))
    await user.selectOptions(screen.getByLabelText('Status'), 'AGENDADA')
    await waitFor(() =>
      expect(mockedApi.listAulas).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'AGENDADA', page: 0 })),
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
    await waitFor(() => expect(screen.getByText(/0 aulas encontradas/)).toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Primeira' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Última' })).toBeDisabled()
  })

  it('mostra erro ao carregar filtro de alunos e permite tentar novamente sem mascarar como vazio', async () => {
    const user = userEvent.setup()
    mockedApi.listAlunosResumo
      .mockRejectedValueOnce(Object.assign(new Error('falha'), { status: 500 }))
      .mockResolvedValueOnce([{ id: 'aluno-1', nome: 'Aluno Um' }])
    renderAgenda()
    expect(await screen.findByText('Erro ao carregar filtro de alunos')).toBeInTheDocument()
    expect(screen.queryByText('Nenhum aluno ativo encontrado.')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(mockedApi.listAlunosResumo.mock.calls.length).toBeGreaterThanOrEqual(2))
    await waitFor(() => expect(screen.queryByText('Erro ao carregar filtro de alunos')).not.toBeInTheDocument())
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
