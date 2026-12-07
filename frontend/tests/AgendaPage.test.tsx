import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import type { AgendaIndicator, AgendaLesson } from '../src/features/agenda/types'

const BASE_LESSONS: AgendaLesson[] = [
  {
    id: 'l1',
    inicioEm: '2026-11-23T09:00:00',
    fimEm: '2026-11-23T10:00:00',
    alunoNome: 'Aluno Exemplo A',
    modalidade: 'Violão',
    status: 'AGENDADA',
  },
  {
    id: 'l2',
    inicioEm: '2026-11-23T09:00:00',
    fimEm: '2026-11-23T10:00:00',
    alunoNome: 'Aluno Exemplo B',
    modalidade: 'Canto',
    status: 'DADA',
  },
  {
    id: 'l3',
    inicioEm: '2026-11-23T14:00:00',
    fimEm: '2026-11-23T15:00:00',
    alunoNome: 'Aluno Exemplo C',
    modalidade: 'Piano',
    status: 'FALTA',
  },
  {
    id: 'l4',
    inicioEm: '2026-11-24T10:00:00',
    fimEm: '2026-11-24T11:00:00',
    alunoNome: 'Aluno Exemplo D',
    modalidade: 'Teoria musical',
    status: 'CANCELADA',
  },
]

const ANALYTICS_INDICATORS: AgendaIndicator[] = [
  { id: 'visitas', label: 'Visitas à página pública', value: 'Indisponível', status: 'placeholder' },
  { id: 'cliques', label: 'Cliques no CTA de WhatsApp', value: 'Indisponível', status: 'placeholder' },
  { id: 'conversao', label: 'Taxa de conversão', value: 'Indisponível', status: 'placeholder' },
]

function mockMatchMedia(matches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mql = {
    matches,
    media: '(min-width: 768px)',
    onchange: null,
    addEventListener: (_: 'change', listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener)
    },
    removeEventListener: (_: 'change', listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener)
    },
    dispatchEvent: () => true,
  } as unknown as MediaQueryList

  vi.stubGlobal('matchMedia', vi.fn().mockImplementation(() => mql))
  return {
    setMatches(next: boolean) {
      ;(mql as unknown as { matches: boolean }).matches = next
      const event = { matches: next, media: mql.media } as MediaQueryListEvent
      listeners.forEach((listener) => listener(event))
    },
  }
}

function renderAgenda(options?: {
  initialDate?: string
  initialView?: 'day' | 'week'
  today?: string
  lessons?: AgendaLesson[]
  indicators?: AgendaIndicator[]
  matchDesktop?: boolean
}) {
  mockMatchMedia(options?.matchDesktop ?? true)
  return render(
    <AgendaPage
      lessons={options?.lessons ?? BASE_LESSONS}
      indicators={options?.indicators ?? ANALYTICS_INDICATORS}
      initialDate={options?.initialDate ?? '2026-11-23'}
      initialView={options?.initialView}
      today={options?.today ?? '2026-11-23'}
    />,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AgendaPage - C1', () => {
  it('renderiza a página com indicadores, controles e agenda', () => {
    renderAgenda()

    expect(screen.getByRole('heading', { name: 'Indicadores' })).toBeInTheDocument()
    expect(screen.getByText('Visitas à página pública')).toBeInTheDocument()
    expect(screen.getByText('Cliques no CTA de WhatsApp')).toBeInTheDocument()
    expect(screen.getByText('Taxa de conversão')).toBeInTheDocument()
    expect(screen.queryByText('Total recebido no mês')).not.toBeInTheDocument()
    expect(screen.queryByText('Cobranças em atraso')).not.toBeInTheDocument()
    expect(screen.getAllByText('Indisponível')).toHaveLength(3)

    expect(screen.getByRole('button', { name: 'Dia' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Semana' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Período anterior' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Próximo período' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hoje' })).toBeInTheDocument()
    expect(screen.getByLabelText('Selecionar data')).toBeInTheDocument()

    const table = screen.getByRole('table', { name: 'Agenda semanal' })
    expect(within(table).getByRole('columnheader', { name: 'Horário' })).toBeInTheDocument()
    expect(within(table).getAllByRole('columnheader').length).toBe(8)
    expect(within(table).getAllByRole('rowheader').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Sem aula/i).length).toBeGreaterThan(0)
    expect(table.querySelector('caption')).toHaveTextContent(
      'Agenda semanal com aulas organizadas por horário e dia da semana.',
    )
  }, 15000)

  it('alterna entre visualização diária e semanal', async () => {
    const user = userEvent.setup()
    renderAgenda({ matchDesktop: true })

    expect(screen.getByRole('table', { name: 'Agenda semanal' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Semana' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Dia' }))
    expect(screen.queryByRole('table', { name: 'Agenda semanal' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Dia' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dia' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Semana' }))
    expect(screen.getByRole('table', { name: 'Agenda semanal' })).toBeInTheDocument()
  })

  it('navega para período anterior e seguinte', async () => {
    const user = userEvent.setup()
    renderAgenda({ initialDate: '2026-11-23', initialView: 'day' })

    const dateInput = screen.getByLabelText('Selecionar data') as HTMLInputElement
    expect(dateInput.value).toBe('2026-11-23')

    await user.click(screen.getByRole('button', { name: 'Próximo período' }))
    expect((screen.getByLabelText('Selecionar data') as HTMLInputElement).value).toBe('2026-11-24')

    await user.click(screen.getByRole('button', { name: 'Período anterior' }))
    expect((screen.getByLabelText('Selecionar data') as HTMLInputElement).value).toBe('2026-11-23')
  })

  it('usa today como data inicial padrão e preserva initialDate quando informado', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <AgendaPage lessons={BASE_LESSONS} today="2026-11-23" initialView="day" />,
    )

    expect((screen.getByLabelText('Selecionar data') as HTMLInputElement).value).toBe('2026-11-23')
    unmount()

    renderAgenda({ initialDate: '2026-11-25', initialView: 'day', today: '2026-11-23' })
    expect((screen.getByLabelText('Selecionar data') as HTMLInputElement).value).toBe('2026-11-25')
    await user.click(screen.getByRole('button', { name: 'Hoje' }))
    expect((screen.getByLabelText('Selecionar data') as HTMLInputElement).value).toBe('2026-11-23')
  })

  it('permite seleção de data', async () => {
    renderAgenda({ initialDate: '2026-11-23', initialView: 'day' })

    const input = screen.getByLabelText('Selecionar data') as HTMLInputElement
    fireEvent.change(input, { target: { value: '2026-11-24' } })

    expect(input.value).toBe('2026-11-24')
    expect(screen.getAllByText('Aluno Exemplo D').length).toBeGreaterThanOrEqual(1)
  })

  it('exibe aulas com horário, aluno, modalidade e status', () => {
    renderAgenda({ initialView: 'day', initialDate: '2026-11-23' })

    expect(screen.getAllByText('09:00 - 10:00').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Aluno Exemplo A').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Violão').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Agendada').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Dada').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Falta').length).toBeGreaterThanOrEqual(1)
  })

  it('exibe múltiplas aulas simultâneas no mesmo horário', () => {
    renderAgenda({ initialView: 'day', initialDate: '2026-11-23' })

    expect(screen.getAllByText('Aluno Exemplo A').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Aluno Exemplo B').length).toBeGreaterThanOrEqual(1)
    const sameTime = screen.getAllByText('09:00 - 10:00')
    expect(sameTime.length).toBeGreaterThanOrEqual(2)
  })

  it('exibe estado de dia sem aulas', () => {
    renderAgenda({ initialView: 'day', initialDate: '2026-11-26' })

    expect(screen.getByText('Nenhuma aula agendada para este dia.')).toBeInTheDocument()
  })

  it('usa visualização semanal no desktop/tablet e diária no celular por padrão', () => {
    const { unmount } = renderAgenda({ matchDesktop: true, initialDate: '2026-11-23' })
    expect(screen.getByRole('table', { name: 'Agenda semanal' })).toBeInTheDocument()
    unmount()

    renderAgenda({ matchDesktop: false, initialDate: '2026-11-23' })
    expect(screen.getByRole('heading', { name: 'Dia' })).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Agenda semanal' })).not.toBeInTheDocument()
  })

  it('preserva a escolha manual após redimensionamento', async () => {
    const user = userEvent.setup()
    const media = mockMatchMedia(true)
    render(
      <AgendaPage lessons={BASE_LESSONS} initialDate="2026-11-23" today="2026-11-23" />,
    )

    expect(screen.getByRole('table', { name: 'Agenda semanal' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Dia' }))
    expect(screen.getByRole('heading', { name: 'Dia' })).toBeInTheDocument()

    media.setMatches(true)
    media.setMatches(false)
    media.setMatches(true)

    expect(screen.getByRole('heading', { name: 'Dia' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dia' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('oferece navegação por teclado e semântica acessível básica', async () => {
    const user = userEvent.setup()
    renderAgenda({ initialView: 'week' })

    const dayButton = screen.getByRole('button', { name: 'Dia' })
    dayButton.focus()
    expect(dayButton).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Dia' })).toHaveAttribute('aria-pressed', 'true')

    const weekButton = screen.getByRole('button', { name: 'Semana' })
    weekButton.focus()
    await user.keyboard(' ')
    expect(screen.getByRole('table', { name: 'Agenda semanal' })).toBeInTheDocument()

    const table = screen.getByRole('table', { name: 'Agenda semanal' })
    expect(within(table).getAllByRole('columnheader').length).toBeGreaterThan(1)
    expect(screen.getByRole('group', { name: 'Alternar visualização' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Navegação do período' })).toBeInTheDocument()
  })
})
