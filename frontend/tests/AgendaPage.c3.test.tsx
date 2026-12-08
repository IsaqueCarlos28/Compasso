import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import * as agendaApi from '../src/features/agenda/services/agendaApi'
import * as alunosApi from '../src/features/alunos/services/alunosApi'
import type { AulaCreationResultApi } from '../src/features/agenda/types/api'

vi.mock('../src/features/agenda/services/agendaApi')
vi.mock('../src/features/alunos/services/alunosApi', () => ({
  listPlanosAluno: vi.fn(),
}))

const mockedApi = vi.mocked(agendaApi)
const mockedAlunosApi = vi.mocked(alunosApi)

const AULA_1 = {
  id: 'aula-1',
  alunoId: 'aluno-1',
  modalidadeId: 'mod-1',
  modalidadeNome: 'Violão',
  planoId: 'plano-1',
  inicioEm: '2026-11-23T09:00:00-03:00',
  fimEm: '2026-11-23T10:00:00-03:00',
  status: 'AGENDADA' as const,
  observacoes: null,
}

function page<T>(content: T[], opts?: { page?: number; last?: boolean; totalPages?: number }) {
  const p = opts?.page ?? 0
  const last = opts?.last ?? true
  return {
    content,
    page: p,
    size: 20,
    totalElements: content.length,
    totalPages: opts?.totalPages ?? (last ? p + 1 : p + 2),
    first: p === 0,
    last,
  }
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

function renderAgenda() {
  return render(<AgendaPage initialDate="2026-11-23" today="2026-11-23" initialView="day" />)
}

beforeEach(() => {
  mockMatchMedia(true)
  mockedApi.listAulas.mockResolvedValue(page([AULA_1]))
  mockedApi.getAula.mockResolvedValue(AULA_1)
  mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
  mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
  mockedAlunosApi.listPlanosAluno.mockResolvedValue([{ id: 'plano-1', alunoId: 'aluno-1', modalidadeId: 'mod-1', frequenciaCobranca: 'MENSAL', valor: 300, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }])
  mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })
  mockedApi.listAlunos.mockResolvedValue(
    page(
      [
        { id: 'aluno-1', nome: 'Aluno Ativo' },
        { id: 'aluno-2', nome: 'Aluna B' },
      ],
      { page: 0, last: true },
    ),
  )
  mockedApi.previewAulaCreation.mockResolvedValue({
    totalAulas: 1,
    totalCobrancasPrevistas: 1,
    cobrancasPrevistas: [
      { inicioEm: '2026-11-23T09:00:00-03:00', valor: 80, vencimentoEm: '2026-11-30' },
    ],
  })
  mockedApi.createAulas.mockResolvedValue({
    aulas: [AULA_1],
    totalCriadas: 1,
    totalCobrancasPrevistas: 1,
  })
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

async function openCreateForm() {
  const user = userEvent.setup()
  renderAgenda()
  await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
  await user.click(screen.getByRole('button', { name: 'Nova aula' }))
  await screen.findByRole('heading', { name: /Criar aula/ })
  return user
}

describe('AgendaPage - C3 criação e recorrência', () => {
  it('abre formulário de criação pela Agenda', async () => {
    await openCreateForm()
    expect(screen.getByLabelText('Aluno')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Contratação/)).toBeInTheDocument()
    expect(screen.getByLabelText('Data')).toBeInTheDocument()
    expect(screen.getByLabelText('Início')).toBeInTheDocument()
    expect(screen.getByLabelText('Fim')).toBeInTheDocument()
  }, 15000)

  it('carrega alunos ativos e contratações', async () => {
    const user = await openCreateForm()
    await waitFor(() => expect(mockedApi.listAlunos).toHaveBeenCalled())
    expect(mockedApi.listAlunos).toHaveBeenCalledWith(
      expect.objectContaining({ ativo: true, page: 0 }),
    )
    expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    expect(screen.getByLabelText(/^Contratação/)).toBeInTheDocument()
  })

  it('permite buscar alunos por nome e carregar mais páginas', async () => {
    mockedApi.listAlunos
      .mockResolvedValueOnce(
        page([{ id: 'aluno-1', nome: 'Aluno Página 1' }], { page: 0, last: false, totalPages: 2 }),
      )
      .mockResolvedValueOnce(
        page([{ id: 'aluno-101', nome: 'Aluno Distante' }], { page: 1, last: true, totalPages: 2 }),
      )
      .mockResolvedValueOnce(
        page([{ id: 'aluno-21', nome: 'Aluno Página 2' }], { page: 0, last: true, totalPages: 1 }),
      )

    const user = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
    await user.click(screen.getByRole('button', { name: 'Nova aula' }))
    await screen.findByRole('heading', { name: /Criar aula/ })

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Aluno Página 1' })).toBeInTheDocument(),
    )
    await user.click(screen.getByRole('button', { name: 'Carregar mais alunos' }))
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Aluno Distante' })).toBeInTheDocument(),
    )

    await user.clear(screen.getByLabelText('Buscar aluno ativo'))
    await user.type(screen.getByLabelText('Buscar aluno ativo'), 'Aluno Página 2')
    await user.click(within(screen.getByRole('heading', { name: /Criar aula/ }).closest('section')!).getByRole('button', { name: 'Buscar' }))
    await waitFor(() =>
      expect(mockedApi.listAlunos).toHaveBeenLastCalledWith(
        expect.objectContaining({ nome: 'Aluno Página 2', page: 0, ativo: true }),
      ),
    )
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Aluno Página 2' })).toBeInTheDocument(),
    )
  })

  it('diferencia lista vazia de alunos de falha ao carregar contratações', async () => {
    mockedApi.listAlunos.mockResolvedValueOnce(page([]))
    await openCreateForm()

    await waitFor(() =>
      expect(screen.getByText('Nenhum aluno ativo encontrado.')).toBeInTheDocument(),
    )
    expect(screen.queryByText('Erro ao carregar contratações')).not.toBeInTheDocument()
    expect(screen.queryByText('Este aluno não tem contratação ativa. Crie uma na ficha do aluno antes de agendar.')).not.toBeInTheDocument()
  })

  it('mostra erro ao carregar contratações quando a consulta do aluno falha', async () => {
    mockedAlunosApi.listPlanosAluno.mockRejectedValueOnce(new Error('falha planos'))
    const user = await openCreateForm()

    await user.selectOptions(await screen.findByLabelText('Aluno'), 'aluno-1')

    await waitFor(() =>
      expect(screen.getByText('Erro ao carregar contratações')).toBeInTheDocument(),
    )
    expect(screen.queryByText('Este aluno não tem contratação ativa. Crie uma na ficha do aluno antes de agendar.')).not.toBeInTheDocument()
  })

  it('valida campos obrigatórios e intervalo de horário', async () => {
    const user = await openCreateForm()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )

    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))
    expect(await screen.findByText('Selecione um aluno ativo.')).toBeInTheDocument()
    expect(screen.getByText('Selecione uma contratação ativa.')).toBeInTheDocument()
    expect(mockedApi.previewAulaCreation).not.toHaveBeenCalled()

    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')
    await user.clear(screen.getByLabelText('Fim'))
    await user.type(screen.getByLabelText('Fim'), '08:00')
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))
    expect(
      await screen.findByText('O horário de fim deve ser depois do início.'),
    ).toBeInTheDocument()
  })

  it('gera prévia de aula única e exibe cobranças previstas', async () => {
    const user = await openCreateForm()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: /Contratação Mensal \(ativa\)/ }).length).toBeGreaterThan(0),
    )
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))

    await waitFor(() => expect(mockedApi.previewAulaCreation).toHaveBeenCalled())
    expect(mockedApi.previewAulaCreation).toHaveBeenCalledWith(
      expect.objectContaining({
        alunoId: 'aluno-1',
        planoId: 'plano-1',
        inicioEm: expect.stringMatching(/^2026-11-23T09:00:00[+-]\d{2}:\d{2}$/),
        fimEm: expect.stringMatching(/^2026-11-23T10:00:00[+-]\d{2}:\d{2}$/),
        repetirSemanalmente: null,
      }),
    )
    expect(await screen.findByText('Prévia das aulas')).toBeInTheDocument()
    const previewSection = screen
      .getByRole('heading', { name: 'Prévia das aulas' })
      .closest('section')
    expect(previewSection).not.toBeNull()
    expect(within(previewSection as HTMLElement).getByText('Total de aulas')).toBeInTheDocument()
    expect(within(previewSection as HTMLElement).getAllByText('1')).toHaveLength(2)
    expect(screen.getByText(/R\$\s?80,00/)).toBeInTheDocument()
  })

  it('gera prévia de série semanal com data final', async () => {
    mockedApi.previewAulaCreation.mockResolvedValueOnce({
      totalAulas: 4,
      totalCobrancasPrevistas: 0,
      cobrancasPrevistas: [],
    })
    const user = await openCreateForm()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: /Contratação Mensal \(ativa\)/ }).length).toBeGreaterThan(0),
    )
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')
    await user.click(screen.getByLabelText('Repetir semanalmente'))
    await user.clear(screen.getByLabelText('Repetir até'))
    await user.type(screen.getByLabelText('Repetir até'), '2026-12-14')
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))

    await waitFor(() =>
      expect(mockedApi.previewAulaCreation).toHaveBeenCalledWith(
        expect.objectContaining({
          repetirSemanalmente: { ate: '2026-12-14' },
        }),
      ),
    )
    expect(await screen.findByText('4')).toBeInTheDocument()
    expect(screen.getByText('Nenhuma cobrança prevista.')).toBeInTheDocument()
  })

  it('invalida prévia quando dados mudam e exige nova prévia antes de confirmar', async () => {
    const user = await openCreateForm()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: /Contratação Mensal \(ativa\)/ }).length).toBeGreaterThan(0),
    )
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))
    await screen.findByText('Prévia das aulas')

    const confirm = screen.getByRole('button', { name: 'Confirmar criação' })
    expect(confirm).toBeEnabled()
    await user.clear(screen.getByLabelText('Observações (opcional)'))
    await user.type(screen.getByLabelText('Observações (opcional)'), 'Mudou')

    expect(screen.getByText('Prévia desatualizada')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar criação' })).toBeDisabled()
  })

  it('confirma criação após prévia válida, atualiza agenda e evita duplo envio', async () => {
    let resolveCreate: ((value: AulaCreationResultApi) => void) | undefined
    mockedApi.createAulas.mockImplementation(
      () =>
        new Promise<AulaCreationResultApi>((resolve) => {
          resolveCreate = resolve
        }),
    )

    const user = await openCreateForm()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: /Contratação Mensal \(ativa\)/ }).length).toBeGreaterThan(0),
    )
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))
    await screen.findByText('Prévia das aulas')

    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))
    expect(mockedApi.createAulas).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Confirmar criação' })).toBeDisabled()

    resolveCreate?.({
      aulas: [AULA_1],
      totalCriadas: 1,
      totalCobrancasPrevistas: 1,
    })

    expect(await screen.findByText('Aula criada com sucesso')).toBeInTheDocument()
    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalledTimes(4))
  })

  it('exibe erro de criação e preserva formulário para nova tentativa', async () => {
    mockedApi.createAulas.mockRejectedValueOnce(
      Object.assign(new Error('conflito'), { status: 409, problem: { detail: 'Conflito' } }),
    )
    mockedApi.createAulas.mockResolvedValueOnce({
      aulas: [AULA_1],
      totalCriadas: 1,
      totalCobrancasPrevistas: 0,
    })

    const user = await openCreateForm()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: /Contratação Mensal \(ativa\)/ }).length).toBeGreaterThan(0),
    )
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))
    await screen.findByText('Prévia das aulas')
    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))

    await waitFor(() => expect(mockedApi.createAulas).toHaveBeenCalled())
    expect(await screen.findByText(/poss.*vel criar a aula/)).toBeInTheDocument()
    expect(screen.getByText('Conflito')).toBeInTheDocument()
    // formul?rio permanece utiliz?vel ap?s erro
    expect(screen.getByLabelText('Aluno')).toHaveValue('aluno-1')
  })

  it('exibe falha na prévia e mantém dados preenchidos', async () => {
    mockedApi.previewAulaCreation.mockRejectedValueOnce(
      Object.assign(new Error('erro'), { status: 400, problem: { detail: 'Dados inválidos' } }),
    )
    const user = await openCreateForm()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: /Contratação Mensal \(ativa\)/ }).length).toBeGreaterThan(0),
    )
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))

    await waitFor(() => expect(mockedApi.previewAulaCreation).toHaveBeenCalled())
    expect(await screen.findByText(/poss.*vel gerar a pr/)).toBeInTheDocument()
    expect(screen.getByText(/Dados inv.*lidos/)).toBeInTheDocument()
    expect(screen.getByLabelText('Aluno')).toHaveValue('aluno-1')
    expect(screen.queryByRole('button', { name: /Confirmar cria/ })).not.toBeInTheDocument()
  })

  it('exibe ausência de contratações ativas como estado vazio', async () => {
    mockedAlunosApi.listPlanosAluno.mockResolvedValue([])
    const user = await openCreateForm()
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() =>
      expect(screen.getByText('Este aluno não tem contratação ativa. Crie uma na ficha do aluno antes de agendar.')).toBeInTheDocument(),
    )
  })

  it('exige data final quando repetição semanal está habilitada', async () => {
    const user = await openCreateForm()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText('Aluno'), 'aluno-1')
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: /Contratação Mensal \(ativa\)/ }).length).toBeGreaterThan(0),
    )
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')
    await user.click(screen.getByLabelText('Repetir semanalmente'))
    await user.clear(screen.getByLabelText('Repetir até'))
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))
    expect(await screen.findByText('Informe a data final da repetição.')).toBeInTheDocument()
  })

  it('ignora resposta antiga de pesquisa de alunos fora de ordem', async () => {
    let resolveMaria!: (value: ReturnType<typeof page<{ id: string; nome: string }>>) => void
    let resolveJoao!: (value: ReturnType<typeof page<{ id: string; nome: string }>>) => void

    mockedApi.listAlunos
      .mockResolvedValueOnce(page([{ id: 'aluno-inicial', nome: 'Aluno Inicial' }]))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveMaria = resolve
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveJoao = resolve
          }),
      )

    const user = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
    await user.click(screen.getByRole('button', { name: 'Nova aula' }))
    await screen.findByRole('heading', { name: /Criar aula/ })
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Aluno Inicial' })).toBeInTheDocument(),
    )

    await user.clear(screen.getByLabelText('Buscar aluno ativo'))
    await user.type(screen.getByLabelText('Buscar aluno ativo'), 'Maria')
    await user.click(within(screen.getByRole('heading', { name: /Criar aula/ }).closest('section')!).getByRole('button', { name: 'Buscar' }))

    await user.clear(screen.getByLabelText('Buscar aluno ativo'))
    await user.type(screen.getByLabelText('Buscar aluno ativo'), 'João')
    await user.click(within(screen.getByRole('heading', { name: /Criar aula/ }).closest('section')!).getByRole('button', { name: 'Buscar' }))

    resolveJoao(page([{ id: 'aluno-joao', nome: 'João Silva' }]))
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'João Silva' })).toBeInTheDocument(),
    )

    resolveMaria(page([{ id: 'aluno-maria', nome: 'Maria Souza' }]))
    await waitFor(() =>
      expect(screen.queryByRole('option', { name: 'Maria Souza' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('option', { name: 'João Silva' })).toBeInTheDocument()
  })

  it('ignora paginação atrasada de pesquisa anterior após troca de busca', async () => {
    let resolveMoreMaria!: (value: ReturnType<typeof page<{ id: string; nome: string }>>) => void
    let resolveJoao!: (value: ReturnType<typeof page<{ id: string; nome: string }>>) => void

    mockedApi.listAlunos
      .mockResolvedValueOnce(
        page([{ id: 'aluno-maria-1', nome: 'Maria 1' }], { page: 0, last: false, totalPages: 2 }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveMoreMaria = resolve
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveJoao = resolve
          }),
      )

    const user = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
    await user.click(screen.getByRole('button', { name: 'Nova aula' }))
    await screen.findByRole('heading', { name: /Criar aula/ })
    await waitFor(() => expect(screen.getByRole('option', { name: 'Maria 1' })).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Carregar mais alunos' }))

    await user.clear(screen.getByLabelText('Buscar aluno ativo'))
    await user.type(screen.getByLabelText('Buscar aluno ativo'), 'João')
    await user.click(within(screen.getByRole('heading', { name: /Criar aula/ }).closest('section')!).getByRole('button', { name: 'Buscar' }))

    resolveJoao(page([{ id: 'aluno-joao-1', nome: 'João 1' }]))
    await waitFor(() => expect(screen.getByRole('option', { name: 'João 1' })).toBeInTheDocument())

    resolveMoreMaria(
      page([{ id: 'aluno-maria-2', nome: 'Maria 2' }], { page: 1, last: true, totalPages: 2 }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('option', { name: 'Maria 2' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('option', { name: 'João 1' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Maria 1' })).not.toBeInTheDocument()
  })

  it('ignora erro atrasado de pesquisa anterior de alunos', async () => {
    let rejectMaria!: (reason?: unknown) => void
    let resolveJoao!: (value: ReturnType<typeof page<{ id: string; nome: string }>>) => void

    mockedApi.listAlunos
      .mockResolvedValueOnce(page([{ id: 'aluno-inicial', nome: 'Aluno Inicial' }]))
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectMaria = reject
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveJoao = resolve
          }),
      )

    const user = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
    await user.click(screen.getByRole('button', { name: 'Nova aula' }))
    await screen.findByRole('heading', { name: /Criar aula/ })
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Aluno Inicial' })).toBeInTheDocument(),
    )

    await user.clear(screen.getByLabelText('Buscar aluno ativo'))
    await user.type(screen.getByLabelText('Buscar aluno ativo'), 'Maria')
    await user.click(within(screen.getByRole('heading', { name: /Criar aula/ }).closest('section')!).getByRole('button', { name: 'Buscar' }))

    await user.clear(screen.getByLabelText('Buscar aluno ativo'))
    await user.type(screen.getByLabelText('Buscar aluno ativo'), 'João')
    await user.click(within(screen.getByRole('heading', { name: /Criar aula/ }).closest('section')!).getByRole('button', { name: 'Buscar' }))

    resolveJoao(page([{ id: 'aluno-joao', nome: 'João Silva' }]))
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'João Silva' })).toBeInTheDocument(),
    )

    rejectMaria(new Error('Falha antiga'))
    await waitFor(() =>
      expect(screen.queryByText('Erro ao carregar alunos')).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('option', { name: 'João Silva' })).toBeInTheDocument()
  })

  it('não exibe Nova aula no modo estático C1', async () => {
    render(
      <AgendaPage
        initialDate="2026-11-23"
        today="2026-11-23"
        initialView="day"
        lessons={[
          {
            id: 'aula-1',
            inicioEm: '2026-11-23T09:00:00',
            fimEm: '2026-11-23T10:00:00',
            alunoNome: 'Aluno',
            modalidade: 'Violão',
            status: 'AGENDADA',
          },
        ]}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Nova aula' })).not.toBeInTheDocument()
  })
})
