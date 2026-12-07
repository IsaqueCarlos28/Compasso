import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  anonimizarAluno,
  closePlano,
  createAluno,
  createPlano,
  exportarAlunoCsv,
  getAluno,
  inativarAluno,
  listAlunos,
  listCobrancasAluno,
  listHistoricoAulas,
  listPlanosAluno,
  patchAluno,
  patchPlano,
  previewAnonimizacaoAluno,
  previewInativacaoAluno,
  reativarAluno,
} from '../src/features/alunos/services/alunosApi'

const mockApiRequest = vi.fn()
const mockApiDownload = vi.fn()
vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
  apiDownload: (...args: unknown[]) => mockApiDownload(...args),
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

  it('lista histórico, planos e cobranças do aluno', async () => {
    mockApiRequest.mockResolvedValue({ content: [] })
    await listHistoricoAulas('a1', { page: 2, size: 10 })
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/a1/historico-aulas?page=2&size=10')

    mockApiRequest.mockResolvedValue([])
    await listPlanosAluno('a1')
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/a1/planos')

    mockApiRequest.mockResolvedValue({ content: [] })
    await listCobrancasAluno('a1', { page: 0, size: 20 })
    expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas?page=0&size=20&alunoId=a1')
  })

  it('cria, edita e encerra plano', async () => {
    mockApiRequest.mockResolvedValue({ id: 'p1' })
    await createPlano('a1', { modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 100, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 5, prazoVencimentoDias: null })
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/a1/planos', expect.objectContaining({ method: 'POST' }))

    mockApiRequest.mockResolvedValue({ id: 'p1' })
    await patchPlano('p1', { valor: 120 })
    expect(mockApiRequest).toHaveBeenCalledWith('/planos/p1', expect.objectContaining({ method: 'PATCH', headers: { 'Content-Type': 'application/merge-patch+json' } }))

    mockApiRequest.mockResolvedValue(undefined)
    await closePlano('p1')
    expect(mockApiRequest).toHaveBeenCalledWith('/planos/p1/encerramento', { method: 'POST' })
  })

  it('chama prévia e inativação do aluno', async () => {
    mockApiRequest.mockResolvedValueOnce({ aulasFuturas: 2, cobrancasPendentesCancelaveis: 1, cobrancasPagasRelacionadas: 0 })
    await previewInativacaoAluno('a1')
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/a1/inativacao/previa')

    mockApiRequest.mockResolvedValueOnce({ alunoId: 'a1', aulasCanceladas: 2, cobrancasCanceladas: 1 })
    await inativarAluno('a1')
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/a1/inativacao', { method: 'POST' })
  })

  it('reativa aluno', async () => {
    mockApiRequest.mockResolvedValueOnce(undefined)
    await reativarAluno('a1')
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/a1/reativacao', { method: 'POST' })
  })

  it('exporta CSV do aluno com senha', async () => {
    mockApiDownload.mockResolvedValueOnce({ blob: new Blob(['csv']), filename: 'aluno.csv' })
    const result = await exportarAlunoCsv('a1', 'senha-segura')
    expect(mockApiDownload).toHaveBeenCalledWith('/alunos/a1/exportacao', {
      method: 'POST',
      body: JSON.stringify({ senha: 'senha-segura' }),
    })
    expect(result.filename).toBe('aluno.csv')
  })

  it('chama prévia e anonimização do aluno com confirmação explícita', async () => {
    mockApiRequest.mockResolvedValueOnce({ dadosPessoais: ['nome'], registrosPreservados: ['AULA'], totalAulas: 1, totalCobrancas: 2 })
    await previewAnonimizacaoAluno('a1')
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/a1/anonimizacao/previa')

    mockApiRequest.mockResolvedValueOnce(undefined)
    await anonimizarAluno('a1', 'senha-segura')
    expect(mockApiRequest).toHaveBeenCalledWith('/alunos/a1/anonimizacao', {
      method: 'POST',
      body: JSON.stringify({ senha: 'senha-segura', confirmar: true }),
    })
  })
})
