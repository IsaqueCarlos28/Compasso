import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import * as agendaApi from '../src/features/agenda/services/agendaApi'

vi.mock('../src/features/agenda/services/agendaApi')

const mockedApi = vi.mocked(agendaApi)

const AULA_1 = {
  id: 'aula-1',
  alunoId: 'aluno-1',
  planoId: 'plano-1',
  modalidadeId: 'mod-1',
  modalidadeNome: 'Violão',
  inicioEm: '2026-11-23T09:00:00',
  fimEm: '2026-11-23T10:00:00',
  status: 'AGENDADA' as const,
  observacoes: 'Trazer partitura',
}

const AULA_2 = {
  id: 'aula-2',
  alunoId: 'aluno-2',
  planoId: 'plano-2',
  modalidadeId: 'mod-2',
  modalidadeNome: 'Piano',
  inicioEm: '2026-11-23T09:00:00',
  fimEm: '2026-11-23T10:00:00',
  status: 'DADA' as const,
  observacoes: null,
}

function mockMatchMedia(matches: boolean) {
  const mql = {
    matches,
    media: '(min-width: 768px)',
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation(() => mql),
  )
}

function page<T>(content: T[]) {
  return {
    content,
    page: 0,
    size: 100,
    totalElements: content.length,
    totalPages: 1,
    first: true,
    last: true,
  }
}

beforeEach(() => {
  mockMatchMedia(true)
  mockedApi.listAulas.mockResolvedValue(page([AULA_1, AULA_2]))
  mockedApi.getAula.mockResolvedValue(AULA_1)
  mockedApi.listAlunosResumo.mockResolvedValue([
    { id: 'aluno-1', nome: 'Aluno Real A' },
    { id: 'aluno-2', nome: 'Aluno Real B' },
  ])
  mockedApi.listAlunos.mockResolvedValue(
    page([
      { id: 'aluno-1', nome: 'Aluno Real A' },
      { id: 'aluno-2', nome: 'Aluno Real B' },
    ]),
  )
  mockedApi.listModalidadesResumo.mockResolvedValue([
    { id: 'mod-1', nome: 'Violão' },
    { id: 'mod-2', nome: 'Canto' },
  ])
  mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Real A' })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

function renderApiAgenda(props?: Partial<Parameters<typeof AgendaPage>[0]>) {
  return render(
    <AgendaPage initialDate="2026-11-23" today="2026-11-23" initialView="week" {...props} />,
  )
}

describe('AgendaPage - C2 integração', () => {
  it('carrega agenda pela API e renderiza aulas retornadas', async () => {
    renderApiAgenda()

    expect(screen.getByText('Carregando aulas da agenda...')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText('Aluno Real A').length).toBeGreaterThanOrEqual(1))
    expect(screen.getAllByText('Aluno Real B').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Violão').length).toBeGreaterThanOrEqual(1)
    expect(mockedApi.listAulas).toHaveBeenCalled()
  })

  it('consulta aulas por período com inicio e fim em RFC 3339', async () => {
    renderApiAgenda({ initialView: 'day', initialDate: '2026-11-23' })
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalled())
    expect(mockedApi.listAulas).toHaveBeenCalledWith(
      expect.objectContaining({
        inicio: expect.stringMatching(/^2026-11-23T00:00:00[+-]\d{2}:\d{2}$/),
        fim: expect.stringMatching(/^2026-11-23T23:59:59[+-]\d{2}:\d{2}$/),
      }),
    )
  })

  it('suporta visualização diária e semanal com dados da API', async () => {
    const user = userEvent.setup()
    renderApiAgenda({ initialView: 'week' })

    await waitFor(() =>
      expect(screen.getByRole('table', { name: 'Agenda semanal' })).toBeInTheDocument(),
    )
    await user.click(screen.getByRole('button', { name: 'Dia' }))
    expect(screen.getByRole('heading', { name: 'Dia' })).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Agenda semanal' })).not.toBeInTheDocument()
  })

  it('navega entre datas e recarrega período', async () => {
    const user = userEvent.setup()
    renderApiAgenda({ initialView: 'day', initialDate: '2026-11-23' })
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalled())

    await user.click(screen.getByRole('button', { name: 'Próximo período' }))
    await waitFor(() =>
      expect(mockedApi.listAulas).toHaveBeenLastCalledWith(
        expect.objectContaining({
          inicio: expect.stringMatching(/^2026-11-24T00:00:00[+-]\d{2}:\d{2}$/),
          fim: expect.stringMatching(/^2026-11-24T23:59:59[+-]\d{2}:\d{2}$/),
        }),
      ),
    )
  })

  it('exibe estado de agenda sem resultados', async () => {
    mockedApi.listAulas.mockResolvedValueOnce(page([]))
    renderApiAgenda({ initialView: 'day', initialDate: '2026-11-26' })

    await waitFor(() =>
      expect(screen.getByText('Nenhuma aula agendada para este dia.')).toBeInTheDocument(),
    )
  })

  it('exibe estado de carregamento inicial', () => {
    mockedApi.listAulas.mockReturnValue(new Promise(() => {}))
    renderApiAgenda()
    expect(screen.getByText('Carregando aulas da agenda...')).toBeInTheDocument()
  })

  it('exibe erro de consulta e permite tentar novamente', async () => {
    const user = userEvent.setup()
    mockedApi.listAulas.mockRejectedValueOnce(
      Object.assign(new Error('falha'), { status: 500, problem: null }),
    )
    mockedApi.listAulas.mockResolvedValueOnce(page([AULA_1]))

    renderApiAgenda({ initialView: 'day' })

    await waitFor(() => expect(screen.getByText('Serviço indisponível')).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(screen.getAllByText('Aluno Real A').length).toBeGreaterThanOrEqual(1))
  })

  it('abre detalhes da aula usando GET /aulas/{aulaId}', async () => {
    const user = userEvent.setup()
    renderApiAgenda({ initialView: 'day', initialDate: '2026-11-23' })
    await waitFor(() => expect(screen.getAllByText('Aluno Real A').length).toBeGreaterThanOrEqual(1))

    await user.click(screen.getByRole('button', { name: /Aluno Real A.*Abrir detalhes/i }))
    await waitFor(() => expect(mockedApi.getAula).toHaveBeenCalledWith('aula-1'))
    expect(await screen.findByRole('heading', { name: 'Detalhes da aula' })).toBeInTheDocument()
    expect(screen.getByText('Trazer partitura')).toBeInTheDocument()
  })

  it('trata aula não encontrada nos detalhes sem quebrar a agenda', async () => {
    const user = userEvent.setup()
    mockedApi.getAula.mockRejectedValueOnce(
      Object.assign(new Error('not found'), { status: 404, problem: null }),
    )
    renderApiAgenda({ initialView: 'day', initialDate: '2026-11-23' })
    await waitFor(() => expect(screen.getAllByText('Aluno Real A').length).toBeGreaterThanOrEqual(1))

    await user.click(screen.getByRole('button', { name: /Aluno Real A.*Abrir detalhes/i }))
    await waitFor(() => expect(screen.getByText('Aula não encontrada')).toBeInTheDocument())
    expect(screen.getByRole('heading', { name: 'Dia' })).toBeInTheDocument()
  })

  it('trata erro de autenticação/autorização na consulta', async () => {
    mockedApi.listAulas.mockRejectedValueOnce(
      Object.assign(new Error('unauthorized'), { status: 401, problem: null }),
    )
    renderApiAgenda()

    await waitFor(() =>
      expect(screen.getByText('Sessão inválida ou sem permissão')).toBeInTheDocument(),
    )
  })

  it('trata erro de autorização nos detalhes', async () => {
    const user = userEvent.setup()
    mockedApi.getAula.mockRejectedValueOnce(
      Object.assign(new Error('forbidden'), { status: 403, problem: null }),
    )
    renderApiAgenda({ initialView: 'day', initialDate: '2026-11-23' })
    await waitFor(() => expect(screen.getAllByText('Aluno Real A').length).toBeGreaterThanOrEqual(1))

    await user.click(screen.getByRole('button', { name: /Aluno Real A.*Abrir detalhes/i }))
    await waitFor(() => expect(screen.getByText('Acesso não autorizado')).toBeInTheDocument())
  })

  it('não mistura fixtures com dados reais da API', async () => {
    renderApiAgenda({ initialView: 'day', initialDate: '2026-11-23' })
    await waitFor(() => expect(screen.getAllByText('Aluno Real A').length).toBeGreaterThanOrEqual(1))
    expect(screen.queryByText('Aluno Exemplo A')).not.toBeInTheDocument()
    expect(
      screen.queryByText(/demonstração da estrutura da Agenda \(C1\)/i),
    ).not.toBeInTheDocument()
  })
})
