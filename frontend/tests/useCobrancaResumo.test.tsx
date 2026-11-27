import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCobrancaResumo } from '../src/features/financeiro/hooks/useCobrancaResumo'

const mockGetResumo = vi.fn()
vi.mock('../src/features/financeiro/services/financeiroApi', () => ({
  getCobrancaResumoMensal: (...args: unknown[]) => mockGetResumo(...args),
}))

function resumo(mes: string, totalRecebido = 100) {
  return {
    mes,
    totalRecebido,
    distribuicaoVencimento: {
      pago: { quantidade: 1, valorTotal: totalRecebido },
      pendente: { quantidade: 0, valorTotal: 0 },
      emAtraso: { quantidade: 0, valorTotal: 0 },
    },
    quantidadeCobrancasEmAtraso: 0,
  }
}

describe('useCobrancaResumo', () => {
  beforeEach(() => {
    mockGetResumo.mockReset()
  })

  it('carrega resumo do mês e expõe estados', async () => {
    let resolve!: (v: unknown) => void
    mockGetResumo.mockImplementation(() => new Promise((r) => { resolve = r }))
    const { result } = renderHook(() => useCobrancaResumo('2026-05'))

    expect(result.current.isLoading).toBe(true)
    expect(result.current.data).toBeNull()
    await act(async () => { resolve(resumo('2026-05')) })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.mes).toBe('2026-05')
    expect(result.current.error).toBeNull()
  })

  it('troca de mês não mostra dados do mês anterior', async () => {
    mockGetResumo.mockResolvedValueOnce(resumo('2026-05', 100))
    const { result, rerender } = renderHook((mes: string) => useCobrancaResumo(mes), { initialProps: '2026-05' })
    await waitFor(() => expect(result.current.data?.mes).toBe('2026-05'))

    let resolveNext!: (v: unknown) => void
    mockGetResumo.mockImplementation(() => new Promise((r) => { resolveNext = r }))
    rerender('2026-06')

    expect(result.current.isLoading).toBe(true)
    expect(result.current.data).toBeNull()
    await act(async () => { resolveNext(resumo('2026-06', 200)) })
    await waitFor(() => expect(result.current.data?.mes).toBe('2026-06'))
    expect(result.current.data?.totalRecebido).toBe(200)
  })

  it('refresh preserva dados e erro de refresh não apaga dados', async () => {
    mockGetResumo.mockResolvedValueOnce(resumo('2026-05', 100))
    const { result } = renderHook(() => useCobrancaResumo('2026-05'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    mockGetResumo.mockRejectedValueOnce(new Error('falha'))
    await act(async () => { result.current.refetch() })
    await waitFor(() => expect(result.current.isRefreshing).toBe(false))
    expect(result.current.data?.totalRecebido).toBe(100)
    expect(result.current.error).toBeInstanceOf(Error)
  })

  it('ignora resposta tardia de mês anterior', async () => {
    let resolveFirst!: (v: unknown) => void
    let resolveSecond!: (v: unknown) => void
    mockGetResumo
      .mockImplementationOnce(() => new Promise((r) => { resolveFirst = r }))
      .mockImplementationOnce(() => new Promise((r) => { resolveSecond = r }))

    const { result, rerender } = renderHook((mes: string) => useCobrancaResumo(mes), { initialProps: '2026-05' })
    rerender('2026-06')
    await act(async () => { resolveSecond(resumo('2026-06', 200)) })
    await waitFor(() => expect(result.current.data?.mes).toBe('2026-06'))

    await act(async () => { resolveFirst(resumo('2026-05', 100)) })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.mes).toBe('2026-06')
  })

  it('não atualiza estado após desmontagem', async () => {
    let resolve!: (v: unknown) => void
    mockGetResumo.mockImplementation(() => new Promise((r) => { resolve = r }))
    const { unmount } = renderHook(() => useCobrancaResumo('2026-05'))
    unmount()
    await act(async () => { resolve(resumo('2026-05')) })
  })
})
