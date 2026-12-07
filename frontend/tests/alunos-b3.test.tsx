import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlunoDetailPage } from '../src/features/alunos'

const mockApiRequest = vi.fn()
const mockApiDownload = vi.fn()
vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
  apiDownload: (...args: unknown[]) => mockApiDownload(...args),
}))

const alunoId = '11111111-1111-1111-1111-111111111111'
const alunoAtivo = {
  id: alunoId,
  nome: 'Ana Souza',
  telefone: '11999990000',
  email: 'ana@example.invalid',
  dataNascimento: '2000-05-10',
  observacoes: null,
  responsavelLegal: null,
  ativo: true,
}
const alunoInativo = { ...alunoAtivo, ativo: false }
const alunoAnonimizado = { ...alunoAtivo, nome: 'Aluno anonimizado', telefone: null, email: null, dataNascimento: null, observacoes: null, responsavelLegal: null, ativo: false }

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={[`/app/alunos/${alunoId}`]}>
      <Routes>
        <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function mockBaseAluno(current: Record<string, unknown>) {
  mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
    if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(current)
    return Promise.reject(new Error('unexpected ' + path + ' ' + (init?.method ?? 'GET')))
  })
}

beforeEach(() => {
  mockApiRequest.mockReset()
  mockApiDownload.mockReset()
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('B3 Alunos - ciclo de vida e privacidade', () => {
  it('mostra prévia real e inativa aluno após confirmação', async () => {
    const user = userEvent.setup()
    let current: Record<string, unknown> = { ...alunoAtivo }
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(current)
      if (path === `/alunos/${alunoId}/inativacao/previa`) return Promise.resolve({ aulasFuturas: 2, cobrancasPendentesCancelaveis: 1, cobrancasPagasRelacionadas: 3 })
      if (path === `/alunos/${alunoId}/inativacao` && init?.method === 'POST') {
        current = { ...alunoInativo }
        return Promise.resolve({ alunoId, aulasCanceladas: 2, cobrancasCanceladas: 1 })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('button', { name: 'Inativar aluno' }))

    expect(await screen.findByText('Prévia de inativação')).toBeInTheDocument()
    expect(screen.getByText('2', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getAllByText(/Cobranças pagas relacionadas/).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Confirmar inativação' }))
    expect(await screen.findByText(/Aluno inativado/)).toBeInTheDocument()
    expect(mockApiRequest).toHaveBeenCalledWith(`/alunos/${alunoId}/inativacao`, { method: 'POST' })
  })

  it('reativa aluno inativo', async () => {
    const user = userEvent.setup()
    let current: Record<string, unknown> = { ...alunoInativo }
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(current)
      if (path === `/alunos/${alunoId}/reativacao` && init?.method === 'POST') {
        current = { ...alunoAtivo }
        return Promise.resolve(undefined)
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('button', { name: 'Reativar aluno' }))
    expect(await screen.findByText(/Aluno reativado/)).toBeInTheDocument()
  })

  it('exporta CSV apenas após senha e resposta válida', async () => {
    const user = userEvent.setup()
    mockBaseAluno(alunoAtivo)
    const anchorClick = vi.fn()
    const originalCreateElement = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = originalCreateElement(tag)
      if (tag === 'a') vi.spyOn(el as HTMLAnchorElement, 'click').mockImplementation(anchorClick)
      return el
    })
    mockApiDownload.mockResolvedValueOnce({ blob: new Blob(['id,nome'], { type: 'text/csv' }), filename: 'aluno.csv' })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('button', { name: 'Exportar dados' }))
    await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))
    expect(await screen.findByText('Informe sua senha para confirmar a exportação.')).toBeInTheDocument()
    expect(mockApiDownload).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Senha atual'), 'senha-segura')
    await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))

    await waitFor(() => {
      expect(mockApiDownload).toHaveBeenCalledWith(`/alunos/${alunoId}/exportacao`, {
        method: 'POST',
        body: JSON.stringify({ senha: 'senha-segura' }),
      })
    })
    expect(await screen.findByText(/Exportação concluída/)).toBeInTheDocument()
    expect(anchorClick).toHaveBeenCalled()
  })

  it('mostra erro de senha inválida na exportação sem anunciar sucesso', async () => {
    const user = userEvent.setup()
    mockBaseAluno(alunoAtivo)
    mockApiDownload.mockRejectedValueOnce(Object.assign(new Error('Forbidden'), { status: 403, problem: { title: 'Forbidden', detail: 'Senha inválida.' } }))

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('button', { name: 'Exportar dados' }))
    await user.type(screen.getByLabelText('Senha atual'), 'errada')
    await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))

    expect(await screen.findByText('Senha inválida.')).toBeInTheDocument()
    expect(screen.queryByText(/Exportação concluída/)).not.toBeInTheDocument()
  })

  it('anonimiza com prévia, senha e confirmação explícita', async () => {
    const user = userEvent.setup()
    let current: Record<string, unknown> = { ...alunoAtivo }
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(current)
      if (path === `/alunos/${alunoId}/anonimizacao/previa`) return Promise.resolve({ dadosPessoais: ['nome', 'telefone'], registrosPreservados: ['AULA'], totalAulas: 3, totalCobrancas: 2 })
      if (path === `/alunos/${alunoId}/anonimizacao` && init?.method === 'POST') {
        current = { ...alunoAnonimizado }
        return Promise.resolve(undefined)
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('button', { name: 'Anonimizar aluno' }))

    expect(await screen.findByText('Prévia de anonimização')).toBeInTheDocument()
    expect(screen.getByText('nome')).toBeInTheDocument()
    expect(screen.getByText(/Aulas que terão as observações apagadas/)).toBeInTheDocument()

    await user.type(screen.getByLabelText('Senha atual'), 'senha-segura')
    await user.click(screen.getByRole('button', { name: 'Confirmar anonimização' }))
    expect(await screen.findByText('Confirme que você entende que a anonimização é irreversível.')).toBeInTheDocument()
    expect(mockApiRequest).not.toHaveBeenCalledWith(`/alunos/${alunoId}/anonimizacao`, expect.anything())

    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Confirmar anonimização' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(`/alunos/${alunoId}/anonimizacao`, {
        method: 'POST',
        body: JSON.stringify({ senha: 'senha-segura', confirmar: true }),
      })
    })
    expect(await screen.findByText(/Aluno anonimizado com sucesso/)).toBeInTheDocument()
  })

  it('bloqueia edição e ações de ciclo de vida para aluno anonimizado', async () => {
    mockBaseAluno(alunoAnonimizado)

    renderDetail()
    expect(await screen.findByRole('heading', { name: 'Aluno anonimizado' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reativar aluno' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Anonimizar aluno' })).not.toBeInTheDocument()
    expect(screen.getByText(/Este aluno está anonimizado/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar dados' })).toBeInTheDocument()
  })

  it('mostra erro 409 ao reativar aluno em conflito', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(alunoInativo)
      if (path === `/alunos/${alunoId}/reativacao` && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Aluno anonimizado não pode ser reativado.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('button', { name: 'Reativar aluno' }))
    expect(await screen.findByText('Aluno anonimizado não pode ser reativado.')).toBeInTheDocument()
  })

  it('mostra erro quando prévia de inativação falha', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(alunoAtivo)
      if (path === `/alunos/${alunoId}/inativacao/previa`) {
        return Promise.reject(Object.assign(new Error('Not Found'), { status: 404, problem: { title: 'Not Found', detail: 'Aluno não encontrado.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('button', { name: 'Inativar aluno' }))
    expect(await screen.findByText('Aluno não encontrado.')).toBeInTheDocument()
  })

  it('mostra erro 409 na anonimização sem anunciar sucesso', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}` && !init) return Promise.resolve(alunoAtivo)
      if (path === `/alunos/${alunoId}/anonimizacao/previa`) return Promise.resolve({ dadosPessoais: ['nome'], registrosPreservados: ['AULA'], totalAulas: 0, totalCobrancas: 0 })
      if (path === `/alunos/${alunoId}/anonimizacao` && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Aluno já anonimizado.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('button', { name: 'Anonimizar aluno' }))
    await screen.findByText('Prévia de anonimização')
    await user.type(screen.getByLabelText('Senha atual'), 'senha-segura')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Confirmar anonimização' }))

    expect(await screen.findByText('Aluno já anonimizado.')).toBeInTheDocument()
    expect(screen.queryByText(/Aluno anonimizado com sucesso/)).not.toBeInTheDocument()
  })
})
