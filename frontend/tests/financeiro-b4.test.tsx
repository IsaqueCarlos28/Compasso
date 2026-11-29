import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FinanceiroPage, type CobrancaApi } from '../src/features/financeiro'
import { SensitiveCooldownProvider } from '../src/app/providers/SensitiveCooldownProvider'
import { SessionContext, type SessionContextValue } from '../src/app/providers/sessionContext'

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

function resumoResponse(mes = '2026-05') {
  return {
    mes,
    totalRecebido: 200,
    distribuicaoVencimento: {
      pago: { quantidade: 1, valorTotal: 200 },
      pendente: { quantidade: 1, valorTotal: 150.5 },
      emAtraso: { quantidade: 0, valorTotal: 0 },
    },
    quantidadeCobrancasEmAtraso: 2,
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
  const URLStub = class extends URL {
      static override createObjectURL = vi.fn(() => 'blob:test')
      static override revokeObjectURL = vi.fn()
    }
    vi.stubGlobal('URL', URLStub)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('B4 Financeiro', () => {
  it('lista cobranças e aplica filtros por mes e status', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      return Promise.resolve(pageResponse([cobrancaPendente, cobrancaPaga]))
    })

    renderPage()

    expect((await screen.findAllByText('R$ 150,50')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Em atraso').length).toBeGreaterThan(0)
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
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse(current))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        current = [{ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: 'PIX' }]
        return Promise.resolve(current[0])
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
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
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Cobrança não está pendente.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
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
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      if (path.startsWith('/cobrancas?') && !init) {
        calls += 1
        return Promise.resolve(pageResponse(calls === 1 ? [cobrancaPendente] : [{ ...cobrancaPendente, status: 'CANCELADO', situacao: 'CANCELADO' }]))
      }
      if (path === '/cobrancas/cobranca-1/cancelamento' && init?.method === 'POST') return Promise.resolve(undefined)
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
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
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/cancelamento' && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Cobrança não pode ser cancelada.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Cancelar cobrança cobranca-1' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))

    expect(await screen.findByText('Cobrança não pode ser cancelada.')).toBeInTheDocument()
    expect(screen.queryByText('Cobrança cancelada com sucesso.')).not.toBeInTheDocument()
  })

  it('exporta CSV mensal com senha N3 e só anuncia sucesso após download', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      return Promise.resolve(pageResponse([]))
    })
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
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      return Promise.resolve(pageResponse([]))
    })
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
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') return Promise.resolve({ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: null })
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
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
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      if (path.startsWith('/cobrancas?')) {
        return Promise.resolve({ content: [cobrancaPendente], page: path.includes('page=1') ? 1 : 0, size: 20, totalElements: 21, totalPages: 2, first: !path.includes('page=1'), last: path.includes('page=1') })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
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
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      return Promise.resolve(pageResponse([cobrancaPendente]))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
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
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      return Promise.resolve(pageResponse([cobrancaPendente]))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await user.type(screen.getByLabelText('ID do aluno (opcional)'), alunoId)
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith(`/cobrancas?alunoId=${alunoId}&page=0&size=20`)
    })
    expect(screen.queryByText('Informe um ID de aluno válido no formato UUID.')).not.toBeInTheDocument()
  })

  it('trata erro 429 na exportação sem anunciar sucesso', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      return Promise.resolve(pageResponse([]))
    })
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

  it('exibe resumo mensal agregado com valores do backend', async () => {
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve({
        mes: '2026-05', totalRecebido: 1234.56,
        distribuicaoVencimento: {
          pago: { quantidade: 3, valorTotal: 300 },
          pendente: { quantidade: 2, valorTotal: 150.5 },
          emAtraso: { quantidade: 1, valorTotal: 80 },
        },
        quantidadeCobrancasEmAtraso: 9,
      })
      return Promise.resolve(pageResponse([]))
    })
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Resumo mensal' })).toBeInTheDocument()
    expect(await screen.findByText('R$ 1.234,56')).toBeInTheDocument()
    expect(screen.getByText('9')).toBeInTheDocument()
    expect(screen.getByText('Total atual do professor, sem limitar pelo mês selecionado.')).toBeInTheDocument()
  })

  it('troca mês do resumo e trata mês sem movimentação', async () => {
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) {
        const mes = path.split('mes=')[1]?.split('&')[0]
        if (mes === '2026-06') return Promise.resolve({
          mes: '2026-06', totalRecebido: 0,
          distribuicaoVencimento: { pago: { quantidade: 0, valorTotal: 0 }, pendente: { quantidade: 0, valorTotal: 0 }, emAtraso: { quantidade: 0, valorTotal: 0 } },
          quantidadeCobrancasEmAtraso: 2,
        })
        return Promise.resolve(resumoResponse(mes ?? '2026-05'))
      }
      return Promise.resolve(pageResponse([]))
    })
    renderPage()
    await screen.findByRole('heading', { name: 'Resumo mensal' })
    const mesInput = screen.getByLabelText('Mês do resumo')
    fireEvent.change(mesInput, { target: { value: '2026-06' } })
    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/resumo?mes=2026-06')
    })
    expect((await screen.findAllByText('0 cobrança(s)')).length).toBeGreaterThanOrEqual(3)
  })

  it('mostra erro no resumo e permite tentar novamente', async () => {
    const user = userEvent.setup()
    let calls = 0
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) {
        calls += 1
        if (calls === 1) return Promise.reject(Object.assign(new Error('err'), { status: 500, problem: { title: 'Erro', detail: 'Falha no resumo.' } }))
        return Promise.resolve(resumoResponse('2026-05'))
      }
      return Promise.resolve(pageResponse([]))
    })
    renderPage()
    expect(await screen.findByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Total recebido no mês')).toBeInTheDocument()
  })


  it('baixa bem-sucedida atualiza listagem e resumo do mês selecionado', async () => {
    const user = userEvent.setup()
    let cobrancasCalls = 0
    const resumoMeses: string[] = []
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) {
        const mes = path.split('mes=')[1]?.split('&')[0] ?? ''
        resumoMeses.push(mes)
        return Promise.resolve(resumoResponse(mes || '2026-05'))
      }
      if (path.startsWith('/cobrancas?') && !init) {
        cobrancasCalls += 1
        return Promise.resolve(pageResponse(cobrancasCalls === 1 ? [cobrancaPendente] : [{ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: 'PIX' }]))
      }
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        return Promise.resolve({ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: 'PIX' })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    fireEvent.change(screen.getByLabelText('Mês do resumo'), { target: { value: '2026-06' } })
    await waitFor(() => expect(resumoMeses).toContain('2026-06'))
    const resumoAntes = resumoMeses.length

    await user.click(screen.getByRole('button', { name: 'Baixar cobrança cobranca-1' }))
    await user.type(screen.getByLabelText('Data de recebimento'), '2026-05-12')
    await user.click(screen.getByRole('button', { name: 'Confirmar baixa' }))

    expect(await screen.findByText('Baixa registrada com sucesso.')).toBeInTheDocument()
    await waitFor(() => expect(resumoMeses.length).toBe(resumoAntes + 1))
    expect(resumoMeses[resumoMeses.length - 1]).toBe('2026-06')
    expect(cobrancasCalls).toBeGreaterThanOrEqual(2)
  })

  it('cancelamento bem-sucedido atualiza listagem e resumo', async () => {
    const user = userEvent.setup()
    let resumoCalls = 0
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) {
        resumoCalls += 1
        return Promise.resolve(resumoResponse(path.split('mes=')[1]?.split('&')[0] ?? '2026-05'))
      }
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/cancelamento' && init?.method === 'POST') return Promise.resolve(undefined)
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    const resumoAntes = resumoCalls
    await user.click(screen.getByRole('button', { name: 'Cancelar cobrança cobranca-1' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))

    expect(await screen.findByText('Cobrança cancelada com sucesso.')).toBeInTheDocument()
    await waitFor(() => expect(resumoCalls).toBeGreaterThan(resumoAntes))
  })

  it('falha na baixa não atualiza resumo', async () => {
    const user = userEvent.setup()
    let resumoCalls = 0
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) {
        resumoCalls += 1
        return Promise.resolve(resumoResponse(path.split('mes=')[1]?.split('&')[0] ?? '2026-05'))
      }
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Cobrança não está pendente.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await waitFor(() => expect(resumoCalls).toBeGreaterThan(0))
    const resumoAntes = resumoCalls
    await user.click(screen.getByRole('button', { name: 'Baixar cobrança cobranca-1' }))
    await user.type(screen.getByLabelText('Data de recebimento'), '2026-05-12')
    await user.click(screen.getByRole('button', { name: 'Confirmar baixa' }))

    expect(await screen.findByText('Cobrança não está pendente.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Baixa registrada com sucesso.')).not.toBeInTheDocument())
    expect(resumoCalls).toBe(resumoAntes)
  })

  it('falha no cancelamento não atualiza resumo', async () => {
    const user = userEvent.setup()
    let resumoCalls = 0
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) {
        resumoCalls += 1
        return Promise.resolve(resumoResponse(path.split('mes=')[1]?.split('&')[0] ?? '2026-05'))
      }
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/cancelamento' && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Cobrança não pode ser cancelada.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await waitFor(() => expect(resumoCalls).toBeGreaterThan(0))
    const resumoAntes = resumoCalls
    await user.click(screen.getByRole('button', { name: 'Cancelar cobrança cobranca-1' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))

    expect(await screen.findByText('Cobrança não pode ser cancelada.')).toBeInTheDocument()
    expect(resumoCalls).toBe(resumoAntes)
  })

  it('erro durante atualização preserva resumo anterior e mostra aviso', async () => {
    const user = userEvent.setup()
    let resumoCalls = 0
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) {
        resumoCalls += 1
        const mes = path.split('mes=')[1]?.split('&')[0] ?? '2026-05'
        if (resumoCalls === 1) return Promise.resolve(resumoResponse(mes))
        if (resumoCalls === 2) return Promise.reject(Object.assign(new Error('err'), { status: 500, problem: { title: 'Erro', detail: 'Falha ao atualizar.' } }))
        return Promise.resolve({
          mes,
          totalRecebido: 999,
          distribuicaoVencimento: { pago: { quantidade: 1, valorTotal: 999 }, pendente: { quantidade: 0, valorTotal: 0 }, emAtraso: { quantidade: 0, valorTotal: 0 } },
          quantidadeCobrancasEmAtraso: 0,
        })
      }
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        return Promise.resolve({ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: 'PIX' })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    expect(await screen.findByRole('heading', { name: 'Resumo mensal' })).toBeInTheDocument()
    expect(screen.getAllByText('R$ 200,00').length).toBeGreaterThan(0)
    await screen.findByRole('button', { name: 'Baixar cobrança cobranca-1' })

    await user.click(screen.getByRole('button', { name: 'Baixar cobrança cobranca-1' }))
    await user.type(screen.getByLabelText('Data de recebimento'), '2026-05-12')
    await user.click(screen.getByRole('button', { name: 'Confirmar baixa' }))
    expect(await screen.findByText('Baixa registrada com sucesso.')).toBeInTheDocument()

    expect(await screen.findByText('Não foi possível atualizar o resumo')).toBeInTheDocument()
    expect(screen.getByText('Falha ao atualizar.')).toBeInTheDocument()
    expect(screen.getAllByText('R$ 200,00').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect((await screen.findAllByText('R$ 999,00')).length).toBeGreaterThan(0)
  })

  it('mantém Cancelar do formulário de exportação habilitado durante cooldown sensível', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

    try {
      mockApiRequest.mockImplementation((path: string) => {
        if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
        return Promise.resolve(pageResponse([]))
      })
      mockApiDownload.mockRejectedValueOnce(Object.assign(new Error('Too Many Requests'), {
        status: 429,
        problem: { title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' },
        headers: new Headers({ 'Retry-After': '5' }),
        retryAfterSeconds: 5,
      }))

      const session: SessionContextValue = {
        status: 'authenticated',
        user: { id: '019b9f2d-0000-7000-8000-000000000001', email: 'professor@exemplo.test', emailVerificado: true, termosAceitos: true },
        error: null,
        refresh: vi.fn(async () => session.user),
        logout: vi.fn(async () => {}),
        clearSession: vi.fn(),
      }

      render(
        <MemoryRouter initialEntries={['/app/financeiro']}>
          <SessionContext.Provider value={session}>
            <SensitiveCooldownProvider>
              <Routes>
                <Route path="/app/financeiro" element={<FinanceiroPage />} />
              </Routes>
            </SensitiveCooldownProvider>
          </SessionContext.Provider>
        </MemoryRouter>,
      )

      await screen.findByText('Nenhuma cobrança encontrada')
      await user.click(screen.getByRole('button', { name: 'Exportar CSV mensal' }))
      const exportCard = screen.getByRole('heading', { name: /exportar cobranças pagas/i }).closest('section') as HTMLElement
      const exportScope = within(exportCard)

      await user.clear(exportScope.getByLabelText('Mês de referência'))
      await user.type(exportScope.getByLabelText('Mês de referência'), '2026-05')
      await user.type(exportScope.getByLabelText('Senha atual'), 'senha-segura')
      await user.click(exportScope.getByRole('button', { name: 'Exportar CSV' }))

      await waitFor(() => {
        expect(mockApiDownload).toHaveBeenCalledTimes(1)
      })
      expect(await screen.findByText(/Muitas tentativas de confirmação/i)).toBeInTheDocument()

      const cancelar = exportScope.getByRole('button', { name: 'Cancelar' })
      const submit = exportScope.getByRole('button', { name: /Aguarde para tentar novamente|Exportar CSV/i })
      expect(cancelar).not.toBeDisabled()
      expect(submit).toBeDisabled()

      fireEvent.click(submit)
      expect(mockApiDownload).toHaveBeenCalledTimes(1)

      await user.click(cancelar)
      await waitFor(() => {
        expect(screen.queryByRole('heading', { name: /exportar cobranças pagas/i })).not.toBeInTheDocument()
      })
      expect(mockApiDownload).toHaveBeenCalledTimes(1)
      expect(screen.getByRole('button', { name: 'Exportar CSV mensal' })).toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })
})
