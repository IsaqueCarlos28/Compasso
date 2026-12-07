import { StrictMode } from 'react'
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlunoCreatePage, AlunoDetailPage, AlunosPage } from '../src/features/alunos'
import { AlunoLifecycleSection } from '../src/features/alunos/components/AlunoLifecycleSection'
import { useAluno } from '../src/features/alunos/hooks/useAluno'

const mockApiRequest = vi.fn()
const mockApiDownload = vi.fn()

vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
  apiDownload: (...args: unknown[]) => mockApiDownload(...args),
}))

const alunoAtivo = {
  id: '11111111-1111-1111-1111-111111111111',
  nome: 'Ana Souza',
  telefone: '11999990000',
  email: 'ana@example.invalid',
  dataNascimento: '2000-05-10',
  observacoes: 'Observação',
  responsavelLegal: null,
  ativo: true,
}

const pageResponse = {
  content: [alunoAtivo],
  page: 0,
  size: 20,
  totalElements: 1,
  totalPages: 1,
  first: true,
  last: true,
}

function renderAlunosPage() {
  return render(
    <MemoryRouter initialEntries={['/app/alunos']}>
      <Routes>
        <Route path="/app/alunos" element={<AlunosPage />} />
        <Route path="/app/alunos/novo" element={<AlunoCreatePage />} />
        <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockApiRequest.mockReset()
  mockApiDownload.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('B1 Alunos', () => {
  it('lista alunos ativos com paginação e busca', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockResolvedValueOnce(pageResponse)

    renderAlunosPage()

    expect(screen.getByText('Carregando alunos...')).toBeInTheDocument()
    expect(await screen.findByText('Ana Souza')).toBeInTheDocument()
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos?page=0&size=20&ativo=true')

    mockApiRequest.mockResolvedValueOnce({
      ...pageResponse,
      content: [],
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    })

    await user.clear(screen.getByLabelText('Buscar por nome'))
    await user.type(screen.getByLabelText('Buscar por nome'), 'Maria')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith('/alunos?page=0&size=20&nome=Maria&ativo=true')
    })
    expect(await screen.findByText('Nenhum resultado encontrado')).toBeInTheDocument()
  })

  it('cadastra aluno sem exigir plano e envia data civil', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === '/alunos' && init?.method === 'POST') {
        return Promise.resolve({ ...alunoAtivo, id: '22222222-2222-2222-2222-222222222222' })
      }
      if (path.startsWith('/alunos/22222222')) {
        return Promise.resolve({ ...alunoAtivo, id: '22222222-2222-2222-2222-222222222222' })
      }
      return Promise.reject(new Error('unexpected'))
    })

    render(
      <MemoryRouter initialEntries={['/app/alunos/novo']}>
        <Routes>
          <Route path="/app/alunos" element={<AlunosPage />} />
          <Route path="/app/alunos/novo" element={<AlunoCreatePage />} />
          <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Nome'), 'Ana Souza')
    await user.type(screen.getByLabelText('Telefone/WhatsApp'), '11999990000')
    await user.type(screen.getByLabelText('Data de nascimento'), '2000-05-10')
    await user.click(screen.getByRole('button', { name: 'Cadastrar aluno' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/alunos',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            nome: 'Ana Souza',
            telefone: '11999990000',
            dataNascimento: '2000-05-10',
            email: null,
            observacoes: null,
            responsavelLegal: null,
          }),
        }),
      )
    })
    expect(await screen.findByRole('heading', { name: /aluno cadastrado/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /agendar aula/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ir para a ficha/i })).toBeInTheDocument()
  })

  it('consulta ficha por ID sem fallback e mostra 404', async () => {
    mockApiRequest.mockRejectedValueOnce(Object.assign(new Error('Não encontrado'), { status: 404, problem: null }))

    render(
      <MemoryRouter initialEntries={['/app/alunos/33333333-3333-3333-3333-333333333333']}>
        <Routes>
          <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Aluno não encontrado')).toBeInTheDocument()
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/33333333-3333-3333-3333-333333333333')
  })

  it('edita aluno com PATCH parcial e limpa campos opcionais com null', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoAtivo.id}` && !init) return Promise.resolve(alunoAtivo)
      if (path === `/alunos/${alunoAtivo.id}` && init?.method === 'PATCH') {
        return Promise.resolve({ ...alunoAtivo, email: null, observacoes: null, telefone: '11888880000' })
      }
      return Promise.reject(new Error(`unexpected ${path}`))
    })

    render(
      <MemoryRouter initialEntries={[`/app/alunos/${alunoAtivo.id}`]}>
        <Routes>
          <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    await user.clear(screen.getByLabelText('Telefone/WhatsApp'))
    await user.type(screen.getByLabelText('Telefone/WhatsApp'), '11888880000')
    await user.clear(screen.getByLabelText('E-mail (opcional)'))
    await user.clear(screen.getByLabelText('Observações (opcional)'))
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        `/alunos/${alunoAtivo.id}`,
        expect.objectContaining({
          method: 'PATCH',
          headers: { 'Content-Type': 'application/merge-patch+json' },
          body: JSON.stringify({ telefone: '11888880000', email: null, observacoes: null }),
        }),
      )
    })
    expect(await screen.findByText('Aluno atualizado com sucesso.')).toBeInTheDocument()
  })

  it('exige responsável legal para menor de idade no cadastro', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockResolvedValue({})

    render(
      <MemoryRouter initialEntries={['/app/alunos/novo']}>
        <Routes>
          <Route path="/app/alunos/novo" element={<AlunoCreatePage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Nome'), 'Aluno Menor')
    await user.type(screen.getByLabelText('Telefone/WhatsApp'), '11999990000')
    await user.type(screen.getByLabelText('Data de nascimento'), '2015-01-01')
    await user.click(screen.getByRole('button', { name: 'Cadastrar aluno' }))

    expect(await screen.findByText('Informe o nome do responsável legal.')).toBeInTheDocument()
    expect(screen.getByText('Informe o contato do responsável legal.')).toBeInTheDocument()
    expect(mockApiRequest).not.toHaveBeenCalled()
  })

  it('filtra inativos e permite retry em erro', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockRejectedValueOnce(new Error('falha'))
    mockApiRequest.mockResolvedValueOnce({ ...pageResponse, content: [{ ...alunoAtivo, ativo: false }], totalElements: 1 })

    renderAlunosPage()
    expect(await screen.findByText('Erro ao carregar alunos')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument()

    mockApiRequest.mockResolvedValueOnce({ ...pageResponse, content: [], totalElements: 0 })
    await user.selectOptions(screen.getByLabelText('Situação'), 'inativos')
    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith('/alunos?page=0&size=20&ativo=false')
    })
  })

  it('UI-B-03: mantém dados anteriores e sinaliza desatualização após falha em atualização posterior', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockResolvedValueOnce(pageResponse)
    renderAlunosPage()

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument()

    mockApiRequest.mockRejectedValueOnce(new Error('falha atualização'))
    await user.clear(screen.getByLabelText('Buscar por nome'))
    await user.type(screen.getByLabelText('Buscar por nome'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(await screen.findByText('Não foi possível atualizar a lista de alunos')).toBeInTheDocument()
    expect(screen.getByText(/Os dados exibidos podem estar desatualizados./)).toBeInTheDocument()
    expect(screen.getByText('Ana Souza')).toBeInTheDocument()

    mockApiRequest.mockResolvedValueOnce({
      ...pageResponse,
      content: [{ ...alunoAtivo, nome: 'Ana Atualizada' }],
    })
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(await screen.findByText('Ana Atualizada')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByText('Não foi possível atualizar a lista de alunos')).not.toBeInTheDocument()
      expect(screen.queryByText(/Os dados exibidos podem estar desatualizados./)).not.toBeInTheDocument()
    })
  })

  it('não vaza dados do aluno anterior ao trocar de :alunoId na mesma rota', async () => {
    const user = userEvent.setup()

    const alunoA = {
      ...alunoAtivo,
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      nome: 'Aluno A',
      email: 'a@example.invalid',
    }
    const alunoB = {
      ...alunoAtivo,
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      nome: 'Aluno B',
      email: 'b@example.invalid',
    }

    let resolveAInitial!: (value: unknown) => void
    let resolveB!: (value: unknown) => void

    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoA.id}`) {
        return new Promise((resolve) => {
          resolveAInitial = resolve
        })
      }
      if (path === `/alunos/${alunoB.id}`) {
        return new Promise((resolve) => {
          resolveB = resolve
        })
      }
      return Promise.reject(new Error(`unexpected ${path}`))
    })

    render(
      <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
        <Routes>
          <Route
            path="/app/alunos/:alunoId"
            element={
              <>
                <AlunoDetailPage />
                <Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link>
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    resolveAInitial(alunoA)
    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    expect(screen.getByText('a@example.invalid')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Ir para B' }))

    await waitFor(() => {
      expect(screen.queryByText('Aluno A')).not.toBeInTheDocument()
      expect(screen.queryByText('a@example.invalid')).not.toBeInTheDocument()
    })
    expect(screen.getByText('Carregando ficha do aluno...')).toBeInTheDocument()

    resolveB(alunoB)
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    expect(screen.getByText('b@example.invalid')).toBeInTheDocument()
    expect(screen.queryByText('Aluno A')).not.toBeInTheDocument()
  })

  it('ignora resposta obsoleta quando refetch cria requisição concorrente para o mesmo aluno', async () => {
    const alunoA = {
      ...alunoAtivo,
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      nome: 'Aluno A v1',
      email: 'a-v1@example.invalid',
    }
    const alunoAAtualizado = {
      ...alunoA,
      nome: 'Aluno A v2',
      email: 'a-v2@example.invalid',
    }
    const alunoAObsoleto = {
      ...alunoA,
      nome: 'Aluno A obsoleto',
      email: 'a-obsoleto@example.invalid',
    }

    const pendingRequests: Array<{ resolve: (value: unknown) => void; reject: (reason?: unknown) => void }> = []
    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoA.id}`) {
        return new Promise((resolve, reject) => {
          pendingRequests.push({ resolve, reject })
        })
      }
      return Promise.reject(new Error(`unexpected ${path}`))
    })

    const { result } = renderHook(() => useAluno(alunoA.id))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledTimes(1)
    })
    expect(pendingRequests).toHaveLength(1)
    expect(result.current.isLoading).toBe(true)
    expect(result.current.aluno).toBeNull()
    expect(result.current.error).toBeNull()

    await act(async () => {
      result.current.refetch()
    })

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledTimes(2)
    })
    expect(pendingRequests).toHaveLength(2)
    expect(result.current.isLoading).toBe(true)
    expect(result.current.aluno).toBeNull()
    expect(result.current.error).toBeNull()

    await act(async () => {
      pendingRequests[1]!.resolve(alunoAAtualizado)
    })

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })
    expect(result.current.aluno).toEqual(alunoAAtualizado)
    expect(result.current.error).toBeNull()

    await act(async () => {
      pendingRequests[0]!.resolve(alunoAObsoleto)
    })

    await waitFor(() => {
      expect(result.current.aluno).toEqual(alunoAAtualizado)
    })
    expect(result.current.aluno?.nome).toBe('Aluno A v2')
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeNull()
    expect(mockApiRequest).toHaveBeenCalledTimes(2)
  })

  it('isolamento A→B: edição não reaproveita valores do aluno anterior', async () => {
    const user = userEvent.setup()
    const alunoA = { ...alunoAtivo, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A', telefone: '11911110000', email: 'a@example.invalid', observacoes: 'Obs A' }
    const alunoB = { ...alunoAtivo, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B', telefone: '11922220000', email: 'b@example.invalid', observacoes: 'Obs B' }
    let resolveBGet!: (value: unknown) => void

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoA.id}` && !init) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}` && !init) return new Promise((resolve) => { resolveBGet = resolve })
      if (path === `/alunos/${alunoB.id}` && init?.method === 'PATCH') {
        return Promise.resolve({ ...alunoB, ...JSON.parse(String(init.body)) })
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(
      <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
        <Routes>
          <Route
            path="/app/alunos/:alunoId"
            element={
              <>
                <AlunoDetailPage />
                <Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link>
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    const nomeInput = screen.getByLabelText('Nome')
    await user.clear(nomeInput)
    await user.type(nomeInput, 'Aluno A alterado')

    await user.click(screen.getByRole('link', { name: 'Ir para B' }))
    await waitFor(() => {
      expect(screen.queryByDisplayValue('Aluno A alterado')).not.toBeInTheDocument()
      expect(screen.queryByText('Obs A')).not.toBeInTheDocument()
    })

    resolveBGet(alunoB)
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    expect(screen.getByText('b@example.invalid')).toBeInTheDocument()
    expect(screen.queryByText('a@example.invalid')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Editar' }))
    expect(screen.getByLabelText('Nome')).toHaveValue('Aluno B')
    expect(screen.getByLabelText('Telefone/WhatsApp')).toHaveValue('11922220000')
    expect(screen.getByLabelText('E-mail (opcional)')).toHaveValue('b@example.invalid')
    expect(screen.getByLabelText('Observações (opcional)')).toHaveValue('Obs B')

    await user.clear(screen.getByLabelText('Observações (opcional)'))
    await user.type(screen.getByLabelText('Observações (opcional)'), 'Obs B nova')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        `/alunos/${alunoB.id}`,
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ observacoes: 'Obs B nova' }),
        }),
      )
    })
    const patchCalls = mockApiRequest.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'PATCH')
    expect(patchCalls).toHaveLength(1)
    expect(String((patchCalls[0]?.[1] as RequestInit).body)).not.toContain('Aluno A')
    expect(String((patchCalls[0]?.[1] as RequestInit).body)).not.toContain('a@example.invalid')
  })

  it('isolamento A→B: prévia de ciclo de vida de A não contamina B', async () => {
    const user = userEvent.setup()
    const alunoA = { ...alunoAtivo, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...alunoAtivo, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    let resolvePreviewA!: (value: unknown) => void

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoA.id}` && !init) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}` && !init) return Promise.resolve(alunoB)
      if (path === `/alunos/${alunoA.id}/inativacao/previa`) return new Promise((resolve) => { resolvePreviewA = resolve })
      if (path.includes('/inativacao/previa')) return Promise.resolve({ aulasFuturas: 0, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 })
      if (path.includes('/inativacao') && init?.method === 'POST') return Promise.reject(new Error('não deveria inativar'))
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(
      <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
        <Routes>
          <Route
            path="/app/alunos/:alunoId"
            element={
              <>
                <AlunoDetailPage />
                <Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link>
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Inativar aluno' }))
    await user.click(screen.getByRole('link', { name: 'Ir para B' }))

    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    expect(screen.queryByText('Prévia de inativação')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirmar inativação' })).not.toBeInTheDocument()

    resolvePreviewA({ aulasFuturas: 9, cobrancasPendentesCancelaveis: 9, cobrancasPagasRelacionadas: 0 })
    await waitFor(() => {
      expect(screen.queryByText('Prévia de inativação')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Confirmar inativação' })).not.toBeInTheDocument()
    })
    const inativarCalls = mockApiRequest.mock.calls.filter(([p, init]) => String(p).includes('/inativacao') && (init as RequestInit | undefined)?.method === 'POST')
    expect(inativarCalls).toHaveLength(0)
  })

  it('isolamento A→B: histórico não exibe registros de A em B', async () => {
    const user = userEvent.setup()
    const alunoA = { ...alunoAtivo, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...alunoAtivo, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    const historicoA = { content: [{ id: 'ha1', alunoId: alunoA.id, modalidadeId: 'm1', inicioEm: '2026-05-01T10:00:00Z', fimEm: '2026-05-01T11:00:00Z', status: 'DADA', observacoes: 'AULA-ALUNO-A' }], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true }
    const historicoB = { content: [{ id: 'hb1', alunoId: alunoB.id, modalidadeId: 'm1', inicioEm: '2026-05-02T10:00:00Z', fimEm: '2026-05-02T11:00:00Z', status: 'DADA', observacoes: 'AULA-ALUNO-B' }], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true }
    let resolveHistoricoB!: (value: unknown) => void

    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoA.id}`) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}`) return Promise.resolve(alunoB)
      if (path.startsWith(`/alunos/${alunoA.id}/historico-aulas`)) return Promise.resolve(historicoA)
      if (path.startsWith(`/alunos/${alunoB.id}/historico-aulas`)) return new Promise((resolve) => { resolveHistoricoB = resolve })
      return Promise.reject(new Error(`unexpected GET ${path}`))
    })

    render(
      <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
        <Routes>
          <Route path="/app/alunos/:alunoId" element={<><AlunoDetailPage /><Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link></>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Histórico de aulas' }))
    expect(await screen.findByText('AULA-ALUNO-A')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Ir para B' }))
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Histórico de aulas' }))

    expect(screen.getByText('Carregando histórico...')).toBeInTheDocument()
    expect(screen.queryByText('AULA-ALUNO-A')).not.toBeInTheDocument()

    resolveHistoricoB(historicoB)
    expect(await screen.findByText('AULA-ALUNO-B')).toBeInTheDocument()
    expect(screen.queryByText('AULA-ALUNO-A')).not.toBeInTheDocument()
  })

  it('isolamento A→B: cobranças não exibem dados de A em B', async () => {
    const user = userEvent.setup()
    const alunoA = { ...alunoAtivo, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...alunoAtivo, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    const cobrancasA = { content: [{ id: 'ca1', alunoId: alunoA.id, planoId: 'p1', aulaId: null, valor: 111.11, periodoInicio: null, periodoFim: null, vencimentoEm: '2026-01-10', status: 'PENDENTE', situacao: 'PENDENTE', recebidoEm: null, formaPagamento: null }], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true }
    const cobrancasB = { content: [{ id: 'cb1', alunoId: alunoB.id, planoId: 'p2', aulaId: null, valor: 222.22, periodoInicio: null, periodoFim: null, vencimentoEm: '2026-02-10', status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-02-11', formaPagamento: 'PIX' }], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true }
    let resolveCobrancasB!: (value: unknown) => void

    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoA.id}`) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}`) return Promise.resolve(alunoB)
      if (path.startsWith('/cobrancas') && String(path).includes(`alunoId=${alunoA.id}`)) return Promise.resolve(cobrancasA)
      if (path.startsWith('/cobrancas') && String(path).includes(`alunoId=${alunoB.id}`)) return new Promise((resolve) => { resolveCobrancasB = resolve })
      return Promise.reject(new Error(`unexpected GET ${path}`))
    })

    render(
      <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
        <Routes>
          <Route path="/app/alunos/:alunoId" element={<><AlunoDetailPage /><Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link></>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Cobranças' }))
    expect(await screen.findByText('R$ 111,11')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Ir para B' }))
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Cobranças' }))

    expect(screen.getByText('Carregando cobranças...')).toBeInTheDocument()
    expect(screen.queryByText('R$ 111,11')).not.toBeInTheDocument()

    resolveCobrancasB(cobrancasB)
    expect(await screen.findByText('R$ 222,22')).toBeInTheDocument()
    expect(screen.queryByText('R$ 111,11')).not.toBeInTheDocument()
  })

  it('isolamento A→B: planos não exibem dados de A em B', async () => {
    const user = userEvent.setup()
    const alunoA = { ...alunoAtivo, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...alunoAtivo, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    const planosA = [{ id: 'pa1', alunoId: alunoA.id, modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 111, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }]
    const planosB = [{ id: 'pb1', alunoId: alunoB.id, modalidadeId: 'm1', frequenciaCobranca: 'POR_AULA', valor: 222, duracaoMinutos: 60, inicioEm: '2026-02-01', diaVencimento: null, prazoVencimentoDias: 7, status: 'ATIVO', encerradoEm: null }]
    let resolvePlanosB!: (value: unknown) => void

    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoA.id}`) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}`) return Promise.resolve(alunoB)
      if (path === `/alunos/${alunoA.id}/planos`) return Promise.resolve(planosA)
      if (path === `/alunos/${alunoB.id}/planos`) return new Promise((resolve) => { resolvePlanosB = resolve })
      return Promise.reject(new Error(`unexpected GET ${path}`))
    })

    render(
      <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
        <Routes>
          <Route path="/app/alunos/:alunoId" element={<><AlunoDetailPage /><Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link></>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    expect(await screen.findByText(/R\$\s*111,00/)).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Ir para B' }))
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))

    expect(screen.getByText('Carregando contratações...')).toBeInTheDocument()
    expect(screen.queryByText(/R\$\s*111,00/)).not.toBeInTheDocument()

    resolvePlanosB(planosB)
    expect(await screen.findByText(/R\$\s*222,00/)).toBeInTheDocument()
    expect(screen.queryByText(/R\$\s*111,00/)).not.toBeInTheDocument()
  })

  it('isolamento A→B: erro/requisição tardia de A não contamina B', async () => {
    const user = userEvent.setup()
    const alunoA = { ...alunoAtivo, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...alunoAtivo, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    let rejectHistoricoA!: (reason?: unknown) => void
    let resolveHistoricoB!: (value: unknown) => void
    const historicoB = { content: [{ id: 'hb1', alunoId: alunoB.id, modalidadeId: 'm1', inicioEm: '2026-05-02T10:00:00Z', fimEm: '2026-05-02T11:00:00Z', status: 'DADA', observacoes: 'B-OK' }], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true }

    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoA.id}`) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}`) return Promise.resolve(alunoB)
      if (path.startsWith(`/alunos/${alunoA.id}/historico-aulas`)) return new Promise((_resolve, reject) => { rejectHistoricoA = reject })
      if (path.startsWith(`/alunos/${alunoB.id}/historico-aulas`)) return new Promise((resolve) => { resolveHistoricoB = resolve })
      return Promise.reject(new Error(`unexpected GET ${path}`))
    })

    render(
      <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
        <Routes>
          <Route path="/app/alunos/:alunoId" element={<><AlunoDetailPage /><Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link></>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Histórico de aulas' }))
    expect(screen.getByText('Carregando histórico...')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Ir para B' }))
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Histórico de aulas' }))
    expect(screen.getByText('Carregando histórico...')).toBeInTheDocument()

    rejectHistoricoA(new Error('falha antiga A'))
    await waitFor(() => {
      expect(screen.queryByText('Erro ao carregar histórico')).not.toBeInTheDocument()
    })
    expect(screen.queryByText('Não foi possível carregar o histórico de aulas.')).not.toBeInTheDocument()

    resolveHistoricoB(historicoB)
    expect(await screen.findByText('B-OK')).toBeInTheDocument()
    expect(screen.queryByText('Erro ao carregar histórico')).not.toBeInTheDocument()
  })
})

describe('Frente B - StrictMode e lifecycle', () => {
  const alunoId = '11111111-1111-1111-1111-111111111111'
  const aluno = {
    id: alunoId,
    nome: 'Ana Souza',
    telefone: '11999990000',
    email: 'ana@example.invalid',
    dataNascimento: '2000-05-10',
    observacoes: null,
    responsavelLegal: null,
    ativo: true,
  }

  beforeEach(() => {
    mockApiRequest.mockReset()
    mockApiDownload.mockReset()
  })
  afterEach(() => {
    cleanup()
  })

  it('PATCH do aluno funciona sob React.StrictMode', async () => {
    const user = userEvent.setup()
    const patchBodies: unknown[] = []
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(aluno)
      if (path === `/alunos/${alunoId}` && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body))
        patchBodies.push(body)
        return Promise.resolve({ ...aluno, ...body })
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(
      <StrictMode>
        <MemoryRouter initialEntries={[`/app/alunos/${alunoId}`]}>
          <Routes>
            <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    expect(await screen.findByRole('heading', { name: 'Ana Souza', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    await user.clear(screen.getByLabelText('Telefone/WhatsApp'))
    await user.type(screen.getByLabelText('Telefone/WhatsApp'), '11888880000')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(patchBodies).toHaveLength(1)
    })
    const patchCalls = mockApiRequest.mock.calls.filter(
      ([p, i]) => p === `/alunos/${alunoId}` && (i as RequestInit | undefined)?.method === 'PATCH',
    )
    expect(patchCalls).toHaveLength(1)
    expect(await screen.findByText('Aluno atualizado com sucesso.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Salvar alterações' })).not.toBeInTheDocument()
    expect(screen.getByText('11888880000')).toBeInTheDocument()
  })

  it('inativação funciona sob React.StrictMode', async () => {
    const user = userEvent.setup()
    const inativarCalls: string[] = []
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(aluno)
      if (path === `/alunos/${alunoId}/inativacao/previa`) {
        return Promise.resolve({ aulasFuturas: 2, cobrancasPendentesCancelaveis: 1, cobrancasPagasRelacionadas: 3 })
      }
      if (path === `/alunos/${alunoId}/inativacao` && init?.method === 'POST') {
        inativarCalls.push(path)
        return Promise.resolve({ alunoId, aulasCanceladas: 2, cobrancasCanceladas: 1 })
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(
      <StrictMode>
        <MemoryRouter initialEntries={[`/app/alunos/${alunoId}`]}>
          <Routes>
            <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    expect(await screen.findByRole('heading', { name: 'Ana Souza', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Inativar aluno' }))
    expect(await screen.findByText('Prévia de inativação')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmar inativação' }))

    expect(await screen.findByText(/Aluno inativado\./)).toBeInTheDocument()
    expect(inativarCalls).toHaveLength(1)
    expect(screen.queryByText('Prévia de inativação')).not.toBeInTheDocument()
  })

  it('criação de plano funciona sob React.StrictMode', async () => {
    const user = userEvent.setup()
    const planos: Array<Record<string, unknown>> = []
    const createBodies: unknown[] = []
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(aluno)
      if (path === '/professor/modalidades') {
        return Promise.resolve([{ id: 'm1', nome: 'Violão', descricao: null, valorReferencia: 80, frequenciaCobrancaPadrao: 'MENSAL', duracaoMinutos: 60, ativa: true }])
      }
      if (path === `/alunos/${alunoId}/planos` && !init) return Promise.resolve(planos)
      if (path === `/alunos/${alunoId}/planos` && init?.method === 'POST') {
        const body = JSON.parse(String(init.body))
        createBodies.push(body)
        const created = { id: 'p-strict', alunoId, ...body, status: 'ATIVO', encerradoEm: null }
        planos.push(created)
        return Promise.resolve(created)
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(
      <StrictMode>
        <MemoryRouter initialEntries={[`/app/alunos/${alunoId}`]}>
          <Routes>
            <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    expect(await screen.findByRole('heading', { name: 'Ana Souza', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    await user.click(await screen.findByRole('button', { name: 'Criar contratação' }))
    await user.selectOptions(await screen.findByLabelText('Modalidade'), 'm1')
    await user.type(screen.getByLabelText('Valor'), '150')
    await user.type(screen.getByLabelText('Início'), '2026-01-01')
    await user.type(screen.getByLabelText('Dia de vencimento (1-28)'), '10')
    await user.click(screen.getByRole('button', { name: 'Criar contratação' }))

    expect(await screen.findByText('Contratação criada.')).toBeInTheDocument()
    expect(createBodies).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Salvar contratação' })).not.toBeInTheDocument()
  })

  it('proteção A→B preservada sob React.StrictMode', async () => {
    const user = userEvent.setup()
    const alunoA = { ...aluno, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...aluno, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    let resolveInativarA: ((v: unknown) => void) | undefined
    const inativarCalls: string[] = []

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoA.id}` && !init) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}` && !init) return Promise.resolve(alunoB)
      if (path === `/alunos/${alunoA.id}/inativacao/previa`) return Promise.resolve({ aulasFuturas: 1, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 })
      if (path === `/alunos/${alunoA.id}/inativacao` && init?.method === 'POST') {
        inativarCalls.push(path)
        return new Promise((resolve) => { resolveInativarA = resolve })
      }
      if (path.includes('/inativacao') && init?.method === 'POST') return Promise.reject(new Error('inativação inesperada'))
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(
      <StrictMode>
        <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
          <Routes>
            <Route path="/app/alunos/:alunoId" element={<><AlunoDetailPage /><Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link></>} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Inativar aluno' }))
    expect(await screen.findByText('Prévia de inativação')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmar inativação' }))
    await waitFor(() => { expect(inativarCalls.length).toBe(1) })

    await user.click(screen.getByRole('link', { name: 'Ir para B' }))
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()

    resolveInativarA?.({ alunoId: alunoA.id, aulasCanceladas: 1, cobrancasCanceladas: 0 })
    await waitFor(() => {
      expect(screen.queryByText(/Aluno inativado\./)).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    })
    const bInativarCalls = mockApiRequest.mock.calls.filter(([p, i]) => String(p).includes(alunoB.id) && (i as RequestInit | undefined)?.method === 'POST')
    expect(bInativarCalls).toHaveLength(0)
  })

  it('unmount real continua protegido após correção de StrictMode', async () => {
    const user = userEvent.setup()
    const onRefresh = vi.fn()
    let resolveInativar: ((v: unknown) => void) | undefined

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}/inativacao/previa`) {
        return Promise.resolve({ aulasFuturas: 1, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 })
      }
      if (path === `/alunos/${alunoId}/inativacao` && init?.method === 'POST') {
        return new Promise((resolve) => { resolveInativar = resolve })
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    const { unmount } = render(<AlunoLifecycleSection aluno={aluno} onRefresh={onRefresh} />)

    await user.click(screen.getByRole('button', { name: 'Inativar aluno' }))
    expect(await screen.findByText('Prévia de inativação')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmar inativação' }))

    await waitFor(() => { expect(resolveInativar).toBeDefined() })
    const inativarCallsBeforeResolve = mockApiRequest.mock.calls.filter(
      ([p, i]) => p === `/alunos/${alunoId}/inativacao` && (i as RequestInit | undefined)?.method === 'POST',
    )
    expect(inativarCallsBeforeResolve).toHaveLength(1)

    unmount()
    resolveInativar?.({ alunoId, aulasCanceladas: 1, cobrancasCanceladas: 0 })
    await act(async () => { await Promise.resolve() })
    await act(async () => { await Promise.resolve() })

    expect(onRefresh).not.toHaveBeenCalled()
  })

  it('anonimização: prévia tardia de A não contamina B e não dispara ação em B', async () => {
    const user = userEvent.setup()
    const alunoA = { ...aluno, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...aluno, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    let resolvePreviewAnonA: ((v: unknown) => void) | undefined

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoA.id}` && !init) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}` && !init) return Promise.resolve(alunoB)
      if (path === `/alunos/${alunoA.id}/anonimizacao/previa`) return new Promise((resolve) => { resolvePreviewAnonA = resolve })
      if (path.includes('/anonimizacao') && init?.method === 'POST') return Promise.reject(new Error('não deveria anonimizar'))
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(
      <StrictMode>
        <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
          <Routes>
            <Route path="/app/alunos/:alunoId" element={<><AlunoDetailPage /><Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link></>} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Anonimizar aluno' }))
    await user.click(screen.getByRole('link', { name: 'Ir para B' }))
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()

    resolvePreviewAnonA?.({ dadosPessoais: ['nome'], registrosPreservados: ['pagamentos'], totalAulas: 1, totalCobrancas: 1 })
    await waitFor(() => {
      expect(screen.queryByText('Prévia de anonimização')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Confirmar anonimização' })).not.toBeInTheDocument()
    })
    const anonPosts = mockApiRequest.mock.calls.filter(([p, i]) => String(p).includes('/anonimizacao') && (i as RequestInit | undefined)?.method === 'POST')
    expect(anonPosts).toHaveLength(0)
  })

  it('mutação tardia de plano de A não contamina B', async () => {
    const user = userEvent.setup()
    const alunoA = { ...aluno, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...aluno, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    const planosA = [{ id: 'pa1', alunoId: alunoA.id, modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 111, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }]
    const planosB = [{ id: 'pb1', alunoId: alunoB.id, modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 222, duracaoMinutos: 60, inicioEm: '2026-02-01', diaVencimento: 5, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }]
    let resolveCloseA: ((v: unknown) => void) | undefined

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoA.id}` && !init) return Promise.resolve(alunoA)
      if (path === `/alunos/${alunoB.id}` && !init) return Promise.resolve(alunoB)
      if (path === `/alunos/${alunoA.id}/planos` && !init) return Promise.resolve(planosA)
      if (path === `/alunos/${alunoB.id}/planos` && !init) return Promise.resolve(planosB)
      if (path === '/planos/pa1/encerramento' && init?.method === 'POST') return new Promise((resolve) => { resolveCloseA = resolve })
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(
      <StrictMode>
        <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
          <Routes>
            <Route path="/app/alunos/:alunoId" element={<><AlunoDetailPage /><Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link></>} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )

    expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    expect(await screen.findByText(/R\$\s*111,00/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Encerrar' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar encerramento' }))
    await waitFor(() => { expect(resolveCloseA).toBeDefined() })

    await user.click(screen.getByRole('link', { name: 'Ir para B' }))
    expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    expect(await screen.findByText(/R\$\s*222,00/)).toBeInTheDocument()

    resolveCloseA?.(undefined)
    await waitFor(() => {
      expect(screen.queryByText('Contratação encerrada.')).not.toBeInTheDocument()
      expect(screen.getByText(/R\$\s*222,00/)).toBeInTheDocument()
    })
    expect(screen.queryByText(/R\$\s*111,00/)).not.toBeInTheDocument()
  })

  it('exportação CSV de A não dispara download em B após navegação', async () => {
    const user = userEvent.setup()
    const alunoA = { ...aluno, id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', nome: 'Aluno A' }
    const alunoB = { ...aluno, id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', nome: 'Aluno B' }
    let resolveExportA: ((v: unknown) => void) | undefined
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const originalCreateObjectURL = URL.createObjectURL
    const originalRevokeObjectURL = URL.revokeObjectURL
    if (!URL.createObjectURL) URL.createObjectURL = () => 'blob:mock'
    if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {}
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock')
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    try {
      mockApiRequest.mockImplementation((path: string) => {
        if (path === `/alunos/${alunoA.id}`) return Promise.resolve(alunoA)
        if (path === `/alunos/${alunoB.id}`) return Promise.resolve(alunoB)
        return Promise.reject(new Error(`unexpected GET ${path}`))
      })
      mockApiDownload.mockImplementation((path: string, init?: RequestInit) => {
        if (path === `/alunos/${alunoA.id}/exportacao` && init?.method === 'POST') {
          return new Promise((resolve) => { resolveExportA = resolve })
        }
        return Promise.reject(new Error(`unexpected download ${String(init?.method ?? 'GET')} ${path}`))
      })

      render(
        <StrictMode>
          <MemoryRouter initialEntries={[`/app/alunos/${alunoA.id}`]}>
            <Routes>
              <Route path="/app/alunos/:alunoId" element={<><AlunoDetailPage /><Link to={`/app/alunos/${alunoB.id}`}>Ir para B</Link></>} />
            </Routes>
          </MemoryRouter>
        </StrictMode>,
      )

      expect(await screen.findByRole('heading', { name: 'Aluno A', level: 2 })).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Exportar dados' }))
      await user.type(screen.getByLabelText('Senha atual'), 'senha123')
      await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))
      await waitFor(() => { expect(resolveExportA).toBeDefined() })

      await user.click(screen.getByRole('link', { name: 'Ir para B' }))
      expect(await screen.findByRole('heading', { name: 'Aluno B', level: 2 })).toBeInTheDocument()

      resolveExportA?.({ blob: new Blob(['csv']), filename: 'aluno-a.csv' })
      await waitFor(() => {
        expect(clickSpy).not.toHaveBeenCalled()
      })
      expect(screen.queryByText('Exportação concluída. Verifique o arquivo baixado.')).not.toBeInTheDocument()
    } finally {
      clickSpy.mockRestore()
      createObjectURLSpy.mockRestore()
      revokeSpy.mockRestore()
      if (originalCreateObjectURL) URL.createObjectURL = originalCreateObjectURL
      else delete (URL as { createObjectURL?: unknown }).createObjectURL
      if (originalRevokeObjectURL) URL.revokeObjectURL = originalRevokeObjectURL
      else delete (URL as { revokeObjectURL?: unknown }).revokeObjectURL
    }
  })
})
