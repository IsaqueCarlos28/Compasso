import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import * as agendaApi from '../src/features/agenda/services/agendaApi'
import * as alunosApi from '../src/features/alunos/services/alunosApi'

vi.mock('../src/features/agenda/services/agendaApi')
vi.mock('../src/features/alunos/services/alunosApi')

const mockedApi = vi.mocked(agendaApi)
const mockedAlunosApi = vi.mocked(alunosApi)

const AULA_AGENDADA = {
  id: 'aula-1',
  alunoId: 'aluno-1',
  planoId: 'plano-1',
  modalidadeId: 'mod-1',
  modalidadeNome: 'Violão',
  inicioEm: '2026-11-23T09:00:00-03:00',
  fimEm: '2026-11-23T10:00:00-03:00',
  status: 'AGENDADA' as const,
  observacoes: 'Trazer violão',
}

const AULA_DADA = { ...AULA_AGENDADA, status: 'DADA' as const }
const AULA_FALTA = { ...AULA_AGENDADA, status: 'FALTA' as const }
const AULA_CANCELADA = { ...AULA_AGENDADA, status: 'CANCELADA' as const }

function page<T>(content: T[]) {
  return {
    content,
    page: 0,
    size: 20,
    totalElements: content.length,
    totalPages: 1,
    first: true,
    last: true,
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

async function openDetails(user = userEvent.setup()) {
  renderAgenda()
  await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
  await user.click(screen.getByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i }))
  await screen.findByRole('heading', { name: 'Detalhes da aula' })
  return user
}

beforeEach(() => {
  mockMatchMedia(true)
  mockedApi.listAulas.mockResolvedValue(page([AULA_AGENDADA]))
  mockedApi.getAula.mockResolvedValue(AULA_AGENDADA)
  mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
  mockedApi.listModalidadesResumo.mockResolvedValue([
    { id: 'mod-1', nome: 'Violão' },
    { id: 'mod-2', nome: 'Piano' },
  ])
  mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })
  mockedApi.listAlunos.mockResolvedValue(page([{ id: 'aluno-1', nome: 'Aluno Ativo' }]))
  mockedApi.previewAulaCreation.mockResolvedValue({
    totalAulas: 1,
    totalCobrancasPrevistas: 0,
    cobrancasPrevistas: [],
  })
  mockedApi.createAulas.mockResolvedValue({
    aulas: [{ ...AULA_AGENDADA, id: 'aula-nova' }],
    totalCriadas: 1,
    totalCobrancasPrevistas: 0,
  })
  mockedApi.patchAula.mockResolvedValue({
    ...AULA_AGENDADA,
    modalidadeId: 'mod-2',
    observacoes: 'Obs nova',
  })
  mockedApi.rescheduleAula.mockResolvedValue({
    ...AULA_AGENDADA,
    inicioEm: '2026-11-24T11:00:00-03:00',
    fimEm: '2026-11-24T12:00:00-03:00',
  })
  mockedApi.previewAulaCancellation.mockResolvedValue({
    aulaId: 'aula-1',
    status: 'AGENDADA',
    cobranca: { status: 'PENDENTE', valor: 80, vencimentoEm: '2026-11-30' },
  })
  mockedApi.cancelAula.mockResolvedValue(undefined)
  mockedApi.updateAulaStatus.mockResolvedValue({ ...AULA_AGENDADA, status: 'DADA' })
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

describe('AgendaPage - C4 operações sobre aulas existentes', () => {
  it('edita observações via JSON Merge Patch (V8: vínculo imut?vel)', async () => {
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Editar aula' }))
    await screen.findByRole('heading', { name: 'Editar aula' })

    await user.clear(screen.getByLabelText('Observações'))
    await user.type(screen.getByLabelText('Observações'), 'Obs nova')
    await user.click(screen.getByRole('button', { name: 'Salvar edição' }))

    await waitFor(() =>
      expect(mockedApi.patchAula).toHaveBeenCalledWith('aula-1', {
        observacoes: 'Obs nova',
      }),
    )
    expect(mockedApi.rescheduleAula).not.toHaveBeenCalled()
    await waitFor(() => expect(mockedApi.listAulas.mock.calls.length).toBeGreaterThanOrEqual(2))
  }, 15000)

  it('envia observacoes null no PATCH quando observação é limpa', async () => {
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Editar aula' }))
    await screen.findByRole('heading', { name: 'Editar aula' })
    await user.clear(screen.getByLabelText('Observações'))
    await user.click(screen.getByRole('button', { name: 'Salvar edição' }))

    await waitFor(() =>
      expect(mockedApi.patchAula).toHaveBeenCalledWith('aula-1', { observacoes: null }),
    )
  })

  it('trata conflito na edição e bloqueia edição para aula cancelada', async () => {
    mockedApi.patchAula.mockRejectedValueOnce(
      Object.assign(new Error('conflito'), {
        status: 409,
        problem: { detail: 'Conflito de edição' },
      }),
    )
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Editar aula' }))
    await screen.findByRole('heading', { name: 'Editar aula' })
    await user.clear(screen.getByLabelText('Observações'))
    await user.type(screen.getByLabelText('Observações'), 'x')
    await user.click(screen.getByRole('button', { name: 'Salvar edição' }))
    expect(await screen.findByText('Conflito de edição')).toBeInTheDocument()

    cleanup()
    vi.resetAllMocks()
    mockMatchMedia(true)
    mockedApi.listAulas.mockResolvedValue(page([AULA_CANCELADA]))
    mockedApi.getAula.mockResolvedValue(AULA_CANCELADA)
    mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
    mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
    mockedAlunosApi.listPlanosAluno.mockResolvedValue([{ id: 'plano-1', alunoId: 'aluno-1', modalidadeId: 'mod-1', frequenciaCobranca: 'MENSAL', valor: 300, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }])
    mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })

    const user2 = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
    await user2.click(screen.getByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i }))
    await screen.findByRole('heading', { name: 'Detalhes da aula' })
    expect(screen.queryByRole('button', { name: 'Editar aula' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remarcar' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar reposição' })).toBeInTheDocument()
  })

  it('remarca aula via POST /remarcacao preservando identidade', async () => {
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Remarcar' }))
    await screen.findByRole('heading', { name: 'Remarcar aula' })

    await user.clear(screen.getByLabelText('Data'))
    await user.type(screen.getByLabelText('Data'), '2026-11-24')
    await user.clear(screen.getByLabelText('Início'))
    await user.type(screen.getByLabelText('Início'), '11:00')
    await user.clear(screen.getByLabelText('Fim'))
    await user.type(screen.getByLabelText('Fim'), '12:00')
    await user.click(screen.getByRole('button', { name: 'Confirmar remarcação' }))

    await waitFor(() =>
      expect(mockedApi.rescheduleAula).toHaveBeenCalledWith('aula-1', {
        inicioEm: expect.stringMatching(/^2026-11-24T11:00:00[+-]\d{2}:\d{2}$/),
        fimEm: expect.stringMatching(/^2026-11-24T12:00:00[+-]\d{2}:\d{2}$/),
      }),
    )
    expect(mockedApi.patchAula).not.toHaveBeenCalled()
  })

  it('trata conflito na remarcação', async () => {
    mockedApi.rescheduleAula.mockRejectedValueOnce(
      Object.assign(new Error('conflito'), {
        status: 409,
        problem: { detail: 'Conflito de horário' },
      }),
    )
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Remarcar' }))
    await screen.findByRole('heading', { name: 'Remarcar aula' })
    await user.click(screen.getByRole('button', { name: 'Confirmar remarcação' }))
    expect(await screen.findByText('Conflito de horário')).toBeInTheDocument()
  })

  it('consulta prévia de cancelamento, mostra cobrança e confirma 204', async () => {
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Cancelar aula' }))

    await waitFor(() => expect(mockedApi.previewAulaCancellation).toHaveBeenCalledWith('aula-1'))
    expect(await screen.findByText('Prévia de cancelamento')).toBeInTheDocument()
    expect(screen.getByText(/Pendente\s*-\s*R\$\s?80,00\s*-\s*vencimento\s*30\/11\/2026/)).toBeInTheDocument()
    expect(screen.getByText(/R\$\s?80,00/)).toBeInTheDocument()
    expect(mockedApi.cancelAula).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))
    await waitFor(() => expect(mockedApi.cancelAula).toHaveBeenCalledWith('aula-1'))
    expect(await screen.findByText('Aula cancelada com sucesso.')).toBeInTheDocument()
  })

  it('mostra prévia sem cobrança vinculada', async () => {
    mockedApi.previewAulaCancellation.mockResolvedValueOnce({
      aulaId: 'aula-1',
      status: 'AGENDADA',
      cobranca: null,
    })
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Cancelar aula' }))
    expect(await screen.findByText('Nenhuma cobrança vinculada')).toBeInTheDocument()
  })

  it('trata conflito entre prévia e confirmação de cancelamento', async () => {
    mockedApi.cancelAula.mockRejectedValueOnce(
      Object.assign(new Error('conflito'), { status: 409, problem: { detail: 'Estado alterado' } }),
    )
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Cancelar aula' }))
    await screen.findByText('Prévia de cancelamento')
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))
    expect(await screen.findByText('Estado alterado')).toBeInTheDocument()
    await waitFor(() => expect(mockedApi.getAula).toHaveBeenCalled())
  })

  it('altera status AGENDADA->DADA, DADA->FALTA e desfaz para AGENDADA', async () => {
    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Marcar como dada' }))
    await waitFor(() =>
      expect(mockedApi.updateAulaStatus).toHaveBeenCalledWith('aula-1', { status: 'DADA' }),
    )

    cleanup()
    vi.resetAllMocks()
    mockMatchMedia(true)
    mockedApi.listAulas.mockResolvedValue(page([AULA_DADA]))
    mockedApi.getAula.mockResolvedValue(AULA_DADA)
    mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
    mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
    mockedAlunosApi.listPlanosAluno.mockResolvedValue([{ id: 'plano-1', alunoId: 'aluno-1', modalidadeId: 'mod-1', frequenciaCobranca: 'MENSAL', valor: 300, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }])
    mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })
    mockedApi.updateAulaStatus.mockResolvedValue({ ...AULA_DADA, status: 'FALTA' })

    const user2 = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
    await user2.click(screen.getByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i }))
    await screen.findByRole('heading', { name: 'Detalhes da aula' })
    expect(screen.getByRole('button', { name: 'Desfazer para agendada' })).toBeInTheDocument()
    await user2.click(screen.getByRole('button', { name: 'Marcar como falta' }))
    await waitFor(() =>
      expect(mockedApi.updateAulaStatus).toHaveBeenCalledWith('aula-1', { status: 'FALTA' }),
    )
  })

  it('trata 409 ao alterar status e não expõe cancelamento por status', async () => {
    mockedApi.updateAulaStatus.mockRejectedValueOnce(
      Object.assign(new Error('conflito'), {
        status: 409,
        problem: { detail: 'Aula ainda não começou' },
      }),
    )
    const user = await openDetails()
    expect(screen.queryByRole('button', { name: /cancelada/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Marcar como falta' }))
    expect(await screen.findByText('Aula ainda não começou')).toBeInTheDocument()
  })

  it('cria reposição como nova aula sem vínculo reutilizando fluxo C3', async () => {
    mockedApi.listAulas.mockResolvedValue(page([AULA_CANCELADA]))
    mockedApi.getAula.mockResolvedValue(AULA_CANCELADA)
    mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
    mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
    mockedAlunosApi.listPlanosAluno.mockResolvedValue([{ id: 'plano-1', alunoId: 'aluno-1', modalidadeId: 'mod-1', frequenciaCobranca: 'MENSAL', valor: 300, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }])
    mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })
    mockedApi.listAlunos.mockResolvedValue(page([{ id: 'aluno-1', nome: 'Aluno Ativo' }]))

    const user = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
    await user.click(screen.getByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i }))
    await screen.findByRole('heading', { name: 'Detalhes da aula' })

    await user.click(screen.getByRole('button', { name: /Criar reposi/i }))

    await screen.findByRole('heading', { name: /Criar reposi/i })
    expect(screen.getByText(/separada da aula original/i)).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: 'Aluno Ativo' })[0]).toBeInTheDocument(),
    )

    expect(screen.getByLabelText('Aluno')).toHaveValue('aluno-1')
    // V8: contexto da reposi??o preenche plano da aula original; planos s?o carregados para o aluno
    await waitFor(() => expect(mockedAlunosApi.listPlanosAluno).toHaveBeenCalledWith('aluno-1'))
    await waitFor(() =>
      expect(screen.getAllByRole('option', { name: /Contratação Mensal \(ativa\)/ }).length).toBeGreaterThan(0),
    )
    await user.selectOptions(screen.getByLabelText(/^Contratação/), 'plano-1')

    await user.click(screen.getByRole('button', { name: 'Ver prévia' }))
    await screen.findByText('Prévia das aulas')
    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))

    await waitFor(() =>
      expect(mockedApi.createAulas).toHaveBeenCalledWith(
        expect.objectContaining({
          alunoId: 'aluno-1',
          planoId: 'plano-1',
        }),
      ),
    )
    const call = mockedApi.createAulas.mock.calls[0]
    expect(call).toBeDefined()
    const payload = (call as [unknown])[0] as unknown as Record<string, unknown>
    expect(payload).not.toHaveProperty('aulaOrigemId')
  })

  it('não exibe edição, remarcação e cancelamento para aulas DADA e FALTA', async () => {
    for (const aula of [AULA_DADA, AULA_FALTA]) {
      cleanup()
      vi.resetAllMocks()
      mockMatchMedia(true)
      mockedApi.listAulas.mockResolvedValue(page([aula]))
      mockedApi.getAula.mockResolvedValue(aula)
      mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
      mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
      mockedAlunosApi.listPlanosAluno.mockResolvedValue([{ id: 'plano-1', alunoId: 'aluno-1', modalidadeId: 'mod-1', frequenciaCobranca: 'MENSAL', valor: 300, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }])
      mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })

      const user = userEvent.setup()
      renderAgenda()
      await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
      await user.click(screen.getByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i }))
      await screen.findByRole('heading', { name: 'Detalhes da aula' })

      expect(screen.queryByRole('button', { name: 'Editar aula' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Remarcar' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Cancelar aula' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Criar reposição' })).not.toBeInTheDocument()
      // status actions still available for DADA/FALTA
      expect(
        screen.getAllByRole('button', {
          name: /Desfazer para agendada|Marcar como dada|Marcar como falta/,
        }).length,
      ).toBeGreaterThan(0)
    }
  })

  it('não exibe edição, remarcação, cancelamento e status para aula CANCELADA', async () => {
    mockedApi.listAulas.mockResolvedValue(page([AULA_CANCELADA]))
    mockedApi.getAula.mockResolvedValue(AULA_CANCELADA)

    const user = userEvent.setup()
    renderAgenda()
    await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
    await user.click(screen.getByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i }))
    await screen.findByRole('heading', { name: 'Detalhes da aula' })

    expect(screen.queryByRole('button', { name: 'Editar aula' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remarcar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar aula' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Desfazer para agendada' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Marcar como dada' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Marcar como falta' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar reposição' })).toBeInTheDocument()
  })

  it('exibe reposição somente para aula CANCELADA', async () => {
    for (const aula of [AULA_AGENDADA, AULA_DADA, AULA_FALTA]) {
      cleanup()
      vi.resetAllMocks()
      mockMatchMedia(true)
      mockedApi.listAulas.mockResolvedValue(page([aula]))
      mockedApi.getAula.mockResolvedValue(aula)
      mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
      mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
      mockedAlunosApi.listPlanosAluno.mockResolvedValue([{ id: 'plano-1', alunoId: 'aluno-1', modalidadeId: 'mod-1', frequenciaCobranca: 'MENSAL', valor: 300, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }])
      mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })

      const user = userEvent.setup()
      renderAgenda()
      await waitFor(() => expect(screen.getAllByText('Aluno Ativo').length).toBeGreaterThanOrEqual(1))
      await user.click(screen.getByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i }))
      await screen.findByRole('heading', { name: 'Detalhes da aula' })

      expect(screen.queryByRole('button', { name: 'Criar reposição' })).not.toBeInTheDocument()
    }
  })

  it('bloqueia ações concorrentes durante uma mutação', async () => {
    let resolveStatus: ((value: typeof AULA_DADA) => void) | undefined
    mockedApi.updateAulaStatus.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveStatus = resolve as (value: typeof AULA_DADA) => void
        }),
    )

    const user = await openDetails()
    await user.click(screen.getByRole('button', { name: 'Marcar como dada' }))

    await waitFor(() => expect(mockedApi.updateAulaStatus).toHaveBeenCalled())
    expect(screen.getByRole('button', { name: 'Editar aula' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Remarcar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar aula' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Marcar como falta' })).toBeDisabled()

    resolveStatus?.({ ...AULA_AGENDADA, status: 'DADA' })
    await waitFor(() =>
      expect(screen.getByText(/Situação da aula alterada para Dada/i)).toBeInTheDocument(),
    )
  })
})
