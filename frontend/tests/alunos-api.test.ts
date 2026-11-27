import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAluno, getAluno, listAlunos, patchAluno } from '../src/features/alunos/services/alunosApi'

const mockApiRequest = vi.fn()
vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
}))

afterEach(() => {
  mockApiRequest.mockReset()
})

describe('alunosApi', () => {
  it('lista alunos com query params', async () => {
    mockApiRequest.mockResolvedValue({ content: [] })
    await listAlunos({ page: 1, size: 20, nome: 'Ana', ativo: true })
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos?page=1&size=20&nome=Ana&ativo=true')
  })

  it('cria aluno com POST', async () => {
    const payload = { nome: 'Ana', telefone: '1199', dataNascimento: '2000-01-01' }
    mockApiRequest.mockResolvedValue({ id: '1' })
    await createAluno(payload)
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  })

  it('consulta aluno por id', async () => {
    mockApiRequest.mockResolvedValue({ id: 'abc' })
    await getAluno('abc/1')
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/abc%2F1')
  })

  it('atualiza aluno com merge patch', async () => {
    mockApiRequest.mockResolvedValue({ id: 'abc' })
    await patchAluno('abc', { email: null })
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/abc', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/merge-patch+json' },
      body: JSON.stringify({ email: null }),
    })
  })
})
