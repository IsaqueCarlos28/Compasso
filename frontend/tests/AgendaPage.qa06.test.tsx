import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import * as agendaApi from '../src/features/agenda/services/agendaApi'
import * as alunosApi from '../src/features/alunos/services/alunosApi'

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

function page<T>(content: T[]) {
  return {
    content,
    page: 0,
    size: content.length ? 20 : 20,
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
  vi.stubGlobal('matchMedia', vi.fn().mockImplementation(() => mql))
}

describe('AgendaPage - QA-06 ordenação calendário/lista', () => {
  beforeEach(() => {
    mockMatchMedia(true)
    mockedApi.listAulas.mockResolvedValue(page([AULA_1]))
    mockedApi.getAula.mockResolvedValue(AULA_1)
    mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
    mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
    mockedAlunosApi.listPlanosAluno.mockResolvedValue([])
    mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })
    mockedApi.listAlunos.mockResolvedValue(page([{ id: 'aluno-1', nome: 'Aluno Ativo' }]) as never)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('mantém calendário em ordem cronológica quando a ordenação da lista muda', async () => {
    const user = userEvent.setup()
    render(<AgendaPage initialDate="2026-11-23" today="2026-11-23" initialView="week" />)

    await waitFor(() => expect(mockedApi.listAulas).toHaveBeenCalled())

    const sortSelect = await screen.findByLabelText(/Ordenar por/i)
    await user.selectOptions(sortSelect, 'status,desc')

    await waitFor(() => {
      const listCalls = mockedApi.listAulas.mock.calls
        .map((c) => c[0] as unknown as Record<string, unknown>)
        .filter((p) => p.size === 20)
      expect(listCalls.some((p) => p.sort === 'status,desc')).toBe(true)
    })

    const calendarCalls = mockedApi.listAulas.mock.calls
      .map((c) => c[0] as unknown as Record<string, unknown>)
      .filter((p) => p.size === 100)

    expect(calendarCalls.length).toBeGreaterThan(0)
    for (const call of calendarCalls) {
      expect(call.sort).toBe('inicioEm,asc')
    }
  })
})
