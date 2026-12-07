import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import { IndicadoresPage } from '../src/pages/indicadores/IndicadoresPage'
import * as agendaApi from '../src/features/agenda/services/agendaApi'

vi.mock('../src/features/agenda/services/agendaApi')

const mockedApi = vi.mocked(agendaApi)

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
  mockedApi.listAulas.mockResolvedValue(page([]))
  mockedApi.listAlunosResumo.mockResolvedValue([])
  mockedApi.listModalidadesResumo.mockResolvedValue([])
  mockedApi.getIndicadoresPublicos.mockResolvedValue({
    totalVisitas: 120,
    totalCliques: 15,
    taxaConversao: 12.5,
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('Indicadores da página pública (antes exibidos também na Agenda)', () => {
  it('carrega indicadores reais da API e exibe visitas, cliques e taxa de conversão', async () => {
    render(<IndicadoresPage />)

    expect(await screen.findByText('120')).toBeInTheDocument()
    expect(screen.getByText('15')).toBeInTheDocument()
    expect(screen.getByText('12,50%')).toBeInTheDocument()
    expect(screen.getByText('Visitas à página pública')).toBeInTheDocument()
    expect(screen.getByText('Cliques no botão do WhatsApp')).toBeInTheDocument()
    expect(screen.getByText('Visitas que viraram clique')).toBeInTheDocument()
    expect(mockedApi.getIndicadoresPublicos).toHaveBeenCalledTimes(1)
  })

  it('exibe taxa zero quando não existem visitas', async () => {
    mockedApi.getIndicadoresPublicos.mockResolvedValue({
      totalVisitas: 0,
      totalCliques: 0,
      taxaConversao: 0,
    })

    render(<IndicadoresPage />)

    expect(await screen.findByText('0,00%')).toBeInTheDocument()
    expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(2)
  })

  it('exibe estado de carregamento dos indicadores', async () => {
    let resolveIndicators!: (value: { totalVisitas: number; totalCliques: number; taxaConversao: number }) => void
    mockedApi.getIndicadoresPublicos.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveIndicators = resolve
        }),
    )

    render(<IndicadoresPage />)

    expect(await screen.findAllByText('Carregando indicador...')).toHaveLength(3)

    resolveIndicators({ totalVisitas: 1, totalCliques: 1, taxaConversao: 100 })
    expect(await screen.findByText('100,00%')).toBeInTheDocument()
  })

  it('exibe erro e permite nova tentativa', async () => {
    const user = userEvent.setup()
    mockedApi.getIndicadoresPublicos
      .mockRejectedValueOnce(Object.assign(new Error('Falha de rede'), { status: 500 }))
      .mockResolvedValueOnce({ totalVisitas: 10, totalCliques: 2, taxaConversao: 20 })

    render(<IndicadoresPage />)

    expect(await screen.findByText('Erro ao carregar indicadores')).toBeInTheDocument()
    expect(screen.getByText('Falha de rede')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    await waitFor(() => {
      expect(mockedApi.getIndicadoresPublicos).toHaveBeenCalledTimes(2)
    })
    expect(await screen.findByText('20,00%')).toBeInTheDocument()
  })

  it('não exibe indicadores financeiros na integração de Analytics', async () => {
    render(<IndicadoresPage />)

    await screen.findByText('12,50%')
    expect(screen.queryByText(/total recebido no mês/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/cobranças em atraso/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/receita/i)).not.toBeInTheDocument()
  })

  it('não usa fixtures como fonte padrão dos indicadores reais', async () => {
    render(<IndicadoresPage />)

    await screen.findByText('12,50%')
    expect(mockedApi.getIndicadoresPublicos).toHaveBeenCalled()
    expect(screen.queryByText(/dado demonstrativo/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/indisponível/i)).not.toBeInTheDocument()
  })

  it('a Agenda não exibe nem busca os indicadores', async () => {
    render(<AgendaPage initialDate="2026-11-23" initialView="week" />)

    expect(await screen.findByRole('table', { name: 'Agenda semanal' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Indicadores' })).not.toBeInTheDocument()
    expect(mockedApi.getIndicadoresPublicos).not.toHaveBeenCalled()
  })
})
