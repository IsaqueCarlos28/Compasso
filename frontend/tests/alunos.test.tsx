import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlunoCreatePage, AlunoDetailPage, AlunosPage } from '../src/features/alunos'
import { useAluno } from '../src/features/alunos/hooks/useAluno'

const mockApiRequest = vi.fn()

vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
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
    expect(await screen.findByText('Aluno cadastrado com sucesso.')).toBeInTheDocument()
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
})
