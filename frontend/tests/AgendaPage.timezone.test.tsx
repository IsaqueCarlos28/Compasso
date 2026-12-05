import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import type { AgendaLesson } from '../src/features/agenda/types'

const lesson: AgendaLesson = {
  id: 'aula-fuso',
  inicioEm: '2026-11-24T01:00:00Z',
  fimEm: '2026-11-24T02:00:00Z',
  alunoNome: 'Aluno Fuso',
  modalidade: 'Violão',
  status: 'AGENDADA',
}

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

describe('AgendaPage - filtragem pelo dia e horário local', () => {
  it('exibe no dia local correto e não no dia UTC quando os dias diferem', () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo')
    const localDate = '2026-11-23'

    const { unmount } = render(
      <AgendaPage lessons={[lesson]} initialDate={localDate} today={localDate} initialView="day" />,
    )

    expect(screen.getByRole('button', { name: /Aluno Fuso.*Abrir detalhes/i })).toBeInTheDocument()
    expect(screen.getAllByText('22:00 - 23:00').length).toBeGreaterThanOrEqual(1)

    unmount()
    render(
      <AgendaPage
        lessons={[lesson]}
        initialDate="2026-11-24"
        today="2026-11-24"
        initialView="day"
      />,
    )

    expect(
      screen.queryByRole('button', { name: /Aluno Fuso.*Abrir detalhes/i }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Nenhuma aula agendada para este dia.')).toBeInTheDocument()
  })

  it('posiciona a aula no dia e horário locais corretos na visualização semanal', () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo')

    render(
      <AgendaPage
        lessons={[lesson]}
        initialDate="2026-11-23"
        today="2026-11-23"
        initialView="week"
      />,
    )

    expect(screen.getByRole('table', { name: 'Agenda semanal' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Aluno Fuso.*Abrir detalhes/i })).toBeInTheDocument()
    expect(screen.getAllByText('22:00 - 23:00').length).toBeGreaterThanOrEqual(1)
  })
})
