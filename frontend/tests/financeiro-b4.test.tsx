import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FinanceiroPage, type CobrancaApi } from '../src/features/financeiro'

const mockApiRequest = vi.fn()
const mockApiDownload = vi.fn()
vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
  apiDownload: (...args: unknown[]) => mockApiDownload(...args),
}))

const cobrancaPendente: CobrancaApi = {
  id: 'cobranca-1',
  alunoId: 'aluno-1',
  planoId: 'plano-1',
  aulaId: null,
  valor: 150.5,
  periodoInicio: '2026-05-01',
  periodoFim: '2026-05-31',
  vencimentoEm: '2026-05-10',
  status: 'PENDENTE',
  situacao: 'EM_ATRASO',
  recebidoEm: null,
  formaPagamento: null,
}

const cobrancaPaga: CobrancaApi = {
  ...cobrancaPendente,
  id: 'cobranca-2',
  status: 'PAGO',
  situacao: 'PAGO',
  recebidoEm: '2026-05-11',
  formaPagamento: 'PIX',
}

function pageResponse(content: unknown[]) {
  return {
    content,
    page: 0,
    size: 20,
    totalElements: content.length,
    totalPages: 1,
    first: true,
    last: true,
  }
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/app/financeiro']}>
      <Routes>
        <Route path="/app/financeiro" element={<FinanceiroPage />} />
        <Route path="/app/alunos/:alunoId" element={<div>Ficha aluno</div>} />
      </Routes>
    </MemoryRouter>,
  )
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

describe('B4 Financeiro', () => {
  it('lista cobranças e aplica filtros por mes e status', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockResolvedValue(pageResponse([cobrancaPendente, cobrancaPaga]))

    renderPage()

    expect((await screen.findAllByText('R$ 150,50')).length).toBeGreaterThan(0)
    expect(screen.getByText('Em atraso')).toBeInTheDocument()
    expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas?page=0&size=20')

    await user.type(screen.getByLabelText('Mês'), '2026-05')
    await user.selectOptions(screen.getByLabelText('Status'), 'PENDENTE')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith('/cobrancas?mes=2026-05&status=PENDENTE&page=0&size=20')
    })
  })

  it('registra baixa por ID da cobrança com data civil e forma de pagamento', async () => {
    const user = userEvent.setup()
    let current = [cobrancaPendente]
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse(current))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        current = [{ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: 'PIX' }]
        return Promise.resolve(current[0])
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Baixar cobrança cobranca-1' }))

    const baixaCard = screen.getByRole('heading', { name: 'Registrar baixa' }).closest('section')
    expect(baixaCard).not.toBeNull()
    const baixa = within(baixaCard as HTMLElement)
    await user.clear(baixa.getByLabelText('Data de recebimento'))
    await user.type(baixa.getByLabelText('Data de recebimento'), '2026-05-12')
    await user.type(baixa.getByLabelText('Forma de pagamento (opcional)'), 'PIX')
    await user.click(baixa.getByRole('button', { name: 'Confirmar baixa' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/cobranca-1/baixa', {
        method: 'POST',
        body: JSON.stringify({ recebidoEm: '2026-05-12', formaPagamento: 'PIX' }),
      })
    })
    expect(await screen.findByText('Baixa registrada com sucesso.')).toBeInTheDocument()
  })

  it('mostra erro 409 ao baixar cobrança em conflito e não anuncia sucesso', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Cobrança não está pendente.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Baixar cobrança cobranca-1' }))
    await user.type(screen.getByLabelText('Data de recebimento'), '2026-05-12')
    await user.click(screen.getByRole('button', { name: 'Confirmar baixa' }))

    expect(await screen.findByText('Cobrança não está pendente.')).toBeInTheDocument()
    expect(screen.queryByText('Baixa registrada com sucesso.')).not.toBeInTheDocument()
  })

  it('cancela cobrança pendente por ID', async () => {
    const user = userEvent.setup()
    let calls = 0
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path.startsWith('/cobrancas?') && !init) {
        calls += 1
        return Promise.resolve(pageResponse(calls === 1 ? [cobrancaPendente] : [{ ...cobrancaPendente, status: 'CANCELADO', situacao: 'CANCELADO' }]))
      }
      if (path === '/cobrancas/cobranca-1/cancelamento' && init?.method === 'POST') return Promise.resolve(undefined)
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Cancelar cobrança cobranca-1' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/cobranca-1/cancelamento', { method: 'POST' })
    })
    expect(await screen.findByText('Cobrança cancelada com sucesso.')).toBeInTheDocument()
  })

  it('mostra erro 409 no cancelamento e não anuncia sucesso', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/cancelamento' && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Cobrança não pode ser cancelada.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Cancelar cobrança cobranca-1' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))

    expect(await screen.findByText('Cobrança não pode ser cancelada.')).toBeInTheDocument()
    expect(screen.queryByText('Cobrança cancelada com sucesso.')).not.toBeInTheDocument()
  })

  it('exporta CSV mensal com senha N3 e só anuncia sucesso após download', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockResolvedValue(pageResponse([]))
    const anchorClick = vi.fn()
    const originalCreateElement = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = originalCreateElement(tag)
      if (tag === 'a') vi.spyOn(el as HTMLAnchorElement, 'click').mockImplementation(anchorClick)
      return el
    })
    mockApiDownload.mockResolvedValueOnce({ blob: new Blob(['csv'], { type: 'text/csv' }), filename: 'cobrancas-2026-05.csv' })

    renderPage()
    await screen.findByText('Nenhuma cobrança encontrada')
    await user.click(screen.getByRole('button', { name: 'Exportar CSV mensal' }))
    await user.clear(screen.getByLabelText('Mês de referência'))
    await user.type(screen.getByLabelText('Mês de referência'), '2026-05')
    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }))
    expect(await screen.findByText('Informe sua senha para confirmar a exportação.')).toBeInTheDocument()
    expect(mockApiDownload).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Senha atual'), 'senha-segura')
    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }))

    await waitFor(() => {
      expect(mockApiDownload).toHaveBeenCalledWith('/cobrancas/exportacao', {
        method: 'POST',
        body: JSON.stringify({ mes: '2026-05', senha: 'senha-segura' }),
      })
    })
    expect(await screen.findByText('Exportação concluída. Verifique o arquivo baixado.')).toBeInTheDocument()
    expect(anchorClick).toHaveBeenCalled()
  })

  it('não anuncia sucesso quando exportação falha', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockResolvedValue(pageResponse([]))
    mockApiDownload.mockRejectedValueOnce(Object.assign(new Error('Forbidden'), { status: 403, problem: { title: 'Forbidden', detail: 'Senha inválida.' } }))

    renderPage()
    await screen.findByText('Nenhuma cobrança encontrada')
    await user.click(screen.getByRole('button', { name: 'Exportar CSV mensal' }))
    await user.clear(screen.getByLabelText('Mês de referência'))
    await user.type(screen.getByLabelText('Mês de referência'), '2026-05')
    await user.type(screen.getByLabelText('Senha atual'), 'errada')
    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }))

    expect(await screen.findByText('Senha inválida.')).toBeInTheDocument()
    expect(screen.queryByText('Exportação concluída. Verifique o arquivo baixado.')).not.toBeInTheDocument()
  })

  it('envia formaPagamento null quando campo fica vazio na baixa', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') return Promise.resolve({ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: null })
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Baixar cobrança cobranca-1' }))
    await user.type(screen.getByLabelText('Data de recebimento'), '2026-05-12')
    await user.click(screen.getByRole('button', { name: 'Confirmar baixa' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/cobranca-1/baixa', {
        method: 'POST',
        body: JSON.stringify({ recebidoEm: '2026-05-12', formaPagamento: null }),
      })
    })
  })

  it('aplica filtro por alunoId e pagina', async () => {
    const user = userEvent.setup()
    const alunoId = '11111111-1111-1111-1111-111111111111'
    mockApiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/cobrancas?')) {
        return Promise.resolve({ content: [cobrancaPendente], page: path.includes('page=1') ? 1 : 0, size: 20, totalElements: 21, totalPages: 2, first: !path.includes('page=1'), last: path.includes('page=1') })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findByText('R$ 150,50')
    await user.type(screen.getByLabelText('ID do aluno (opcional)'), alunoId)
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith(`/cobrancas?alunoId=${alunoId}&page=0&size=20`)
    })

    await user.click(screen.getByRole('button', { name: 'Próxima' }))
    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith(`/cobrancas?alunoId=${alunoId}&page=1&size=20`)
    })
  })

  it('bloqueia filtro com alunoId inválido e mostra erro acessível', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockResolvedValue(pageResponse([cobrancaPendente]))

    renderPage()
    await screen.findByText('R$ 150,50')
    mockApiRequest.mockClear()

    await user.type(screen.getByLabelText('ID do aluno (opcional)'), 'aluno-invalido')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(await screen.findByText('Informe um ID de aluno válido no formato UUID.')).toBeInTheDocument()
    expect(mockApiRequest).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('ID do aluno (opcional)'))
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    expect(screen.queryByText('Informe um ID de aluno válido no formato UUID.')).not.toBeInTheDocument()
    expect(mockApiRequest).not.toHaveBeenCalled()
  })

  it('aceita alunoId UUID válido no filtro', async () => {
    const user = userEvent.setup()
    const alunoId = '11111111-1111-4111-8111-111111111111'
    mockApiRequest.mockResolvedValue(pageResponse([cobrancaPendente]))

    renderPage()
    await screen.findByText('R$ 150,50')
    await user.type(screen.getByLabelText('ID do aluno (opcional)'), alunoId)
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith(`/cobrancas?alunoId=${alunoId}&page=0&size=20`)
    })
    expect(screen.queryByText('Informe um ID de aluno válido no formato UUID.')).not.toBeInTheDocument()
  })

  it('trata erro 429 na exportação sem anunciar sucesso', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockResolvedValue(pageResponse([]))
    mockApiDownload.mockRejectedValueOnce(Object.assign(new Error('Too Many Requests'), { status: 429, problem: { title: 'Too Many Requests', detail: 'Muitas tentativas. Tente novamente mais tarde.' } }))

    renderPage()
    await screen.findByText('Nenhuma cobrança encontrada')
    await user.click(screen.getByRole('button', { name: 'Exportar CSV mensal' }))
    await user.clear(screen.getByLabelText('Mês de referência'))
    await user.type(screen.getByLabelText('Mês de referência'), '2026-05')
    await user.type(screen.getByLabelText('Senha atual'), 'senha-segura')
    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }))

    expect(await screen.findByText('Muitas tentativas. Tente novamente mais tarde.')).toBeInTheDocument()
    expect(screen.queryByText('Exportação concluída. Verifique o arquivo baixado.')).not.toBeInTheDocument()
  })
})
