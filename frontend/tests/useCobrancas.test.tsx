import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCobrancas } from '../src/features/financeiro/hooks/useCobrancas'

const mockListCobrancas = vi.fn()
vi.mock('../src/features/financeiro/services/financeiroApi', () => ({
  listCobrancas: (...args: unknown[]) => mockListCobrancas(...args),
}))

function page(content: unknown[], pageNum = 0) {
  return {
    content,
    page: pageNum,
    size: 20,
    totalElements: content.length,
    totalPages: 1,
    first: pageNum === 0,
    last: true,
  }
}

const cobranca = { id: 'c1' }

describe('useCobrancas', () => {
  beforeEach(() => {
    mockListCobrancas.mockReset()
  })

  it('primeira carga: expõe loading e depois dados', async () => {
    let resolve!: (v: unknown) => void
    mockListCobrancas.mockImplementation(() => new Promise((r) => { resolve = r }))
    const { result } = renderHook(() => useCobrancas({ page: 0, size: 20 }))

    expect(result.current.isLoading).toBe(true)
    expect(result.current.isRefreshing).toBe(false)
    expect(result.current.data).toBeNull()

    await act(async () => { resolve(page([cobranca])) })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.content).toHaveLength(1)
    expect(result.current.error).toBeNull()
  })

  it('atualização com dados existentes: preserva dados e marca isRefreshing', async () => {
    mockListCobrancas.mockResolvedValueOnce(page([cobranca]))
    const { result, rerender } = renderHook((p: { page: number }) => useCobrancas({ page: p.page, size: 20 }), {
      initialProps: { page: 0 },
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.content[0]).toEqual(cobranca)

    let resolveSecond!: (v: unknown) => void
    mockListCobrancas.mockImplementation(() => new Promise((r) => { resolveSecond = r }))
    rerender({ page: 1 })

    await waitFor(() => expect(result.current.isRefreshing).toBe(true))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.data?.content[0]).toEqual(cobranca)

    await act(async () => { resolveSecond(page([{ id: 'c2' }], 1)) })
    await waitFor(() => expect(result.current.isRefreshing).toBe(false))
    expect(result.current.data?.content[0]).toEqual({ id: 'c2' })
  })

  it('erro durante refresh preserva dados anteriores', async () => {
    mockListCobrancas.mockResolvedValueOnce(page([cobranca]))
    const { result } = renderHook(() => useCobrancas({ page: 0, size: 20 }))
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    mockListCobrancas.mockRejectedValueOnce(new Error('falha'))
    await act(async () => { result.current.refetch() })
    await waitFor(() => expect(result.current.isRefreshing).toBe(false))
    expect(result.current.data?.content[0]).toEqual(cobranca)
    expect(result.current.error).toBeInstanceOf(Error)
  })

  it('resposta tardia não sobrescreve filtro mais recente', async () => {
    let resolveFirst!: (v: unknown) => void
    let resolveSecond!: (v: unknown) => void
    mockListCobrancas
      .mockImplementationOnce(() => new Promise((r) => { resolveFirst = r }))
      .mockImplementationOnce(() => new Promise((r) => { resolveSecond = r }))

    const { result, rerender } = renderHook(
      (p: { status?: 'PENDENTE' | 'PAGO' }) => useCobrancas({ page: 0, size: 20, status: p.status }),
      { initialProps: { status: 'PENDENTE' as 'PENDENTE' | 'PAGO' } },
    )
    rerender({ status: 'PAGO' })

    await act(async () => { resolveSecond(page([{ id: 'pago' }])) })
    await waitFor(() => expect(result.current.data?.content[0]).toEqual({ id: 'pago' }))

    await act(async () => { resolveFirst(page([{ id: 'pendente' }])) })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.content[0]).toEqual({ id: 'pago' })
  })

  it('troca rápida de filtros usa apenas resultado da última consulta', async () => {
    const resolvers: Array<(v: unknown) => void> = []
    mockListCobrancas.mockImplementation(() => new Promise((r) => { resolvers.push(r) }))

    const { result, rerender } = renderHook(
      (p: { mes?: string }) => useCobrancas({ page: 0, size: 20, mes: p.mes }),
      { initialProps: { mes: '2026-01' } },
    )
    rerender({ mes: '2026-02' })
    rerender({ mes: '2026-03' })

    await act(async () => { resolvers[2]?.(page([{ id: 'm3' }])) })
    await waitFor(() => expect(result.current.data?.content[0]).toEqual({ id: 'm3' }))

    await act(async () => { resolvers[0]?.(page([{ id: 'm1' }])) })
    await act(async () => { resolvers[1]?.(page([{ id: 'm2' }])) })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.content[0]).toEqual({ id: 'm3' })
  })

  it('não atualiza estado após desmontagem', async () => {
    let resolve!: (v: unknown) => void
    mockListCobrancas.mockImplementation(() => new Promise((r) => { resolve = r }))
    const { unmount } = renderHook(() => useCobrancas({ page: 0, size: 20 }))
    unmount()
    await act(async () => { resolve(page([cobranca])) })
    // no assertion on state; test passes if no React act/warning about unmounted update
  })
})
