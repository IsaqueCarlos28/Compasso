import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaPage } from '../src/features/agenda'
import * as agendaApi from '../src/features/agenda/services/agendaApi'
import * as alunosApi from '../src/features/alunos/services/alunosApi'

vi.mock('../src/features/agenda/services/agendaApi')
vi.mock('../src/features/alunos/services/alunosApi')

const mockedApi = vi.mocked(agendaApi)
void alunosApi

const AULA = {
  id: 'aula-1',
  alunoId: 'aluno-1',
  planoId: 'plano-1',
  modalidadeId: 'mod-1',
  modalidadeNome: 'Violão',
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
  mockedApi.listAulas.mockResolvedValue(page([AULA]))
  mockedApi.listAlunos.mockResolvedValue(page([{ id: 'aluno-1', nome: 'Aluno Ativo' }]))
  mockedApi.listAlunosResumo.mockResolvedValue([{ id: 'aluno-1', nome: 'Aluno Ativo' }])
  mockedApi.listModalidadesResumo.mockResolvedValue([{ id: 'mod-1', nome: 'Violão' }])
  mockedApi.getAula.mockResolvedValue(AULA)
  mockedApi.getAlunoNome.mockResolvedValue({ id: 'aluno-1', nome: 'Aluno Ativo' })
  mockedApi.getIndicadoresPublicos.mockResolvedValue({
    totalVisitas: 10,
    totalCliques: 2,
    taxaConversao: 20,
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('AgendaPage - C6 regressão acessibilidade/foco', () => {
  it('restaura foco ao fechar detalhes da aula', async () => {
    const user = userEvent.setup()
    render(<AgendaPage initialDate="2026-11-23" initialView="week" />)

    const lessonButton = await screen.findByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i })
    lessonButton.focus()
    await user.click(lessonButton)

    expect(await screen.findByRole('heading', { name: 'Detalhes da aula' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Fechar detalhes' }))

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Detalhes da aula' })).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(lessonButton).toHaveFocus()
    })
  })

  it('fecha detalhes com Escape e restaura foco', async () => {
    const user = userEvent.setup()
    render(<AgendaPage initialDate="2026-11-23" initialView="week" />)

    const lessonButton = await screen.findByRole('button', { name: /Aluno Ativo.*Abrir detalhes/i })
    lessonButton.focus()
    await user.click(lessonButton)

    await screen.findByRole('heading', { name: 'Detalhes da aula' })
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Detalhes da aula' })).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(lessonButton).toHaveFocus()
    })
  })

  it('restaura foco ao fechar painel de criação', async () => {
    const user = userEvent.setup()
    render(<AgendaPage initialDate="2026-11-23" initialView="week" />)

    const createButton = await screen.findByRole('button', { name: 'Nova aula' })
    createButton.focus()
    await user.click(createButton)

    expect(
      await screen.findByRole('heading', { name: /Criar aula/ }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Fechar' }))

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: /Criar aula/ }),
      ).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(createButton).toHaveFocus()
    })
  })
})
