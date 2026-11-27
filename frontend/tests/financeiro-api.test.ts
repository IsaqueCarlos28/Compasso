import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  baixarCobranca,
  cancelarCobranca,
  exportarCobrancasCsv,
  getCobranca,
  getCobrancaResumoMensal,
  listCobrancas,
} from '../src/features/financeiro/services/financeiroApi'

const mockApiRequest = vi.fn()
const mockApiDownload = vi.fn()
vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
  apiDownload: (...args: unknown[]) => mockApiDownload(...args),
}))

afterEach(() => {
  vi.clearAllMocks()
})

describe('financeiroApi', () => {
  it('lista cobrancas com filtros por mes, status e aluno', async () => {
    mockApiRequest.mockResolvedValueOnce({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, first: true, last: true })
    await listCobrancas({ mes: '2026-05', status: 'PENDENTE', alunoId: 'aluno-1', page: 1, size: 10 })

    const calledUrl = mockApiRequest.mock.calls[0]?.[0] as string
    expect(calledUrl).toContain('/cobrancas?')
    expect(calledUrl).toContain('mes=2026-05')
    expect(calledUrl).toContain('status=PENDENTE')
    expect(calledUrl).toContain('alunoId=aluno-1')
    expect(calledUrl).toContain('page=1')
    expect(calledUrl).toContain('size=10')
  })

  it('consulta cobranca por id', async () => {
    mockApiRequest.mockResolvedValueOnce({ id: 'c1' })
    await getCobranca('c1')
    expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/c1')
  })

  it('registra baixa com recebidoEm e formaPagamento', async () => {
    mockApiRequest.mockResolvedValueOnce({ id: 'c1', status: 'PAGO' })
    await baixarCobranca('c1', { recebidoEm: '2026-05-10', formaPagamento: 'PIX' })
    expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/c1/baixa', {
      method: 'POST',
      body: JSON.stringify({ recebidoEm: '2026-05-10', formaPagamento: 'PIX' }),
    })
  })

  it('cancela cobranca pendente pelo id', async () => {
    mockApiRequest.mockResolvedValueOnce(undefined)
    await cancelarCobranca('c1')
    expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/c1/cancelamento', { method: 'POST' })
  })

  it('exporta CSV mensal com mes e senha', async () => {
    mockApiDownload.mockResolvedValueOnce({ blob: new Blob(['csv']), filename: 'cobrancas-2026-05.csv' })
    const result = await exportarCobrancasCsv({ mes: '2026-05', senha: 'senha-segura' })
    expect(mockApiDownload).toHaveBeenCalledWith('/cobrancas/exportacao', {
      method: 'POST',
      body: JSON.stringify({ mes: '2026-05', senha: 'senha-segura' }),
    })
    expect(result.filename).toBe('cobrancas-2026-05.csv')
  })

  it('consulta resumo mensal com mes no formato YYYY-MM', async () => {
    const resumo = {
      mes: '2026-05',
      totalRecebido: 300,
      distribuicaoVencimento: {
        pago: { quantidade: 2, valorTotal: 300 },
        pendente: { quantidade: 1, valorTotal: 100 },
        emAtraso: { quantidade: 1, valorTotal: 50 },
      },
      quantidadeCobrancasEmAtraso: 7,
    }
    mockApiRequest.mockResolvedValueOnce(resumo)
    const result = await getCobrancaResumoMensal('2026-05')
    expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/resumo?mes=2026-05')
    expect(result).toEqual(resumo)
  })
})
