import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import * as agendaApi from '../src/features/agenda/services/agendaApi'
import { getPeriodRange } from '../src/features/agenda/utils/period'

vi.mock('../src/features/agenda/services/agendaApi')

const mockedApi = vi.mocked(agendaApi)

const AULA_1 = {
  id: 'aula-1',
  alunoId: 'aluno-1',
  modalidadeId: 'mod-1',
  inicioEm: '2026-11-23T09:00:00',
  fimEm: '2026-11-23T10:00:00',
  status: 'AGENDADA' as const,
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

function page<T>(content: T[], last = true, pageNumber = 0, totalPages = 1) {
  return {
    content,
    page: pageNumber,
    size: 100,
    totalElements: content.length,
    totalPages,
    first: pageNumber === 0,
    last,
  }
}

beforeEach(() => {
  mockMatchMedia(true)
  mockedApi.listAulas.mockResolvedValue(page([AULA_1]))
  mockedApi.getAula.mockResolvedValue(AULA_1)
  mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Real A' }])
  mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
  mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Real A' })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('Agenda C2 - correção período RFC 3339', () => {
  it('gera intervalo diário em RFC 3339 com offset e preserva data/horários locais', () => {
    const range = getPeriodRange('2026-11-23', 'day')

    expect(range.inicio).toMatch(/^2026-11-23T00:00:00[+-]\d{2}:\d{2}$/)
    expect(range.fim).toMatch(/^2026-11-23T23:59:59[+-]\d{2}:\d{2}$/)
  })

  it('gera intervalo semanal em RFC 3339 preservando limites da semana selecionada', () => {
    const range = getPeriodRange('2026-11-25', 'week') // quarta-feira, semana 23-29/11/2026

    expect(range.inicio).toMatch(/^2026-11-23T00:00:00[+-]\d{2}:\d{2}$/)
    expect(range.fim).toMatch(/^2026-11-29T23:59:59[+-]\d{2}:\d{2}$/)
  })

  it('usa o offset aplicável à data local selecionada', () => {
    const range = getPeriodRange('2026-11-23', 'day')
    const expectedOffsetMinutes = new Date(2026, 10, 23, 0, 0, 0).getTimezoneOffset()
    const sign = expectedOffsetMinutes > 0 ? '-' : '+'
    const abs = Math.abs(expectedOffsetMinutes)
    const hh = String(Math.floor(abs / 60)).padStart(2, '0')
    const mm = String(abs % 60).padStart(2, '0')
    const expectedOffset = `${sign}${hh}:${mm}`

    expect(range.inicio.endsWith(expectedOffset)).toBe(true)
    expect(range.fim.endsWith(expectedOffset)).toBe(true)
  })
})

describe('Agenda C2 - correção paginação', () => {
  it('carrega consulta com uma única página', async () => {
    render(<AgendaPage initialDate="2026-11-23" today="2026-11-23" initialView="day" />)

    await waitFor(() => expect(screen.getByText('Aluno Real A')).toBeInTheDocument())
    expect(mockedApi.listAulas).toHaveBeenCalledTimes(1)
  })

  it('carrega múltiplas páginas até last=true', async () => {
    mockedApi.listAulas
      .mockResolvedValueOnce(page([{ ...AULA_1, id: 'aula-1' }], false, 0, 2))
      .mockResolvedValueOnce(
        page(
          [
            {
              ...AULA_1,
              id: 'aula-2',
              alunoId: 'aluno-2',
              modalidadeId: 'mod-2',
              inicioEm: '2026-11-23T14:00:00',
              fimEm: '2026-11-23T15:00:00',
            },
          ],
          true,
          1,
          2,
        ),
      )
    mockedApi.listAlunosResumo.mockResolvedValue([
      { id: 'aluno-1', nome: 'Aluno Real A' },
      { id: 'aluno-2', nome: 'Aluno Real B' },
    ])
    mockedApi.listModalidadesResumo.mockResolvedValue([
      { id: 'mod-1', nome: 'Violão' },
      { id: 'mod-2', nome: 'Piano' },
    ])

    render(<AgendaPage initialDate="2026-11-23" today="2026-11-23" initialView="day" />)

    await waitFor(() => expect(screen.getByText('Aluno Real A')).toBeInTheDocument())
    expect(screen.getByText('Aluno Real B')).toBeInTheDocument()
    expect(mockedApi.listAulas).toHaveBeenCalledTimes(2)
  })

  it('falha explicitamente quando limite de segurança é atingido com last=false', async () => {
    mockedApi.listAulas.mockImplementation(async ({ page: pageNumber }) =>
      page([{ ...AULA_1, id: `aula-${pageNumber}` }], false, pageNumber ?? 0, 99),
    )

    render(<AgendaPage initialDate="2026-11-23" today="2026-11-23" initialView="day" />)

    await waitFor(() =>
      expect(
        screen.getByText(
          'Não foi possível carregar todos os resultados da agenda. O limite de segurança de paginação foi atingido.',
        ),
      ).toBeInTheDocument(),
    )
    expect(screen.getByText('Erro ao carregar agenda')).toBeInTheDocument()
    expect(screen.queryByText('Aluno Real A')).not.toBeInTheDocument()
  })

  it('permite retry após falha de paginação', async () => {
    const user = userEvent.setup()
    let calls = 0
    mockedApi.listAulas.mockImplementation(async ({ page: pageNumber }) => {
      calls += 1
      if (calls <= 20) {
        return page([{ ...AULA_1, id: `aula-${pageNumber}` }], false, pageNumber ?? 0, 99)
      }
      return page([AULA_1], true, 0, 1)
    })

    render(<AgendaPage initialDate="2026-11-23" today="2026-11-23" initialView="day" />)

    await waitFor(() =>
      expect(screen.getByText(/limite de segurança de paginação/i)).toBeInTheDocument(),
    )
    expect(screen.queryByText('Aluno Real A')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(screen.getByText('Aluno Real A')).toBeInTheDocument())
  })
})
