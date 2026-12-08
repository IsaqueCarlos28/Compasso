import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FinanceiroPage, type CobrancaApi } from '../src/features/financeiro'
import { SensitiveCooldownProvider } from '../src/app/providers/SensitiveCooldownProvider'

const mockApiRequest = vi.fn()
const mockApiDownload = vi.fn()
vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
  apiDownload: (...args: unknown[]) => mockApiDownload(...args),
}))

const cobrancaPendente: CobrancaApi = {
  id: 'cobranca-1',
  alunoId: 'aluno-1',
  alunoNome: 'Ana Silva',
  planoId: 'plano-1',
  modalidadeNome: 'Violão',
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
  return { content, page: 0, size: 20, totalElements: content.length, totalPages: 1, first: true, last: true }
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
    <SensitiveCooldownProvider>
      <MemoryRouter initialEntries={['/app/financeiro']}>
        <Routes>
          <Route path="/app/financeiro" element={<FinanceiroPage />} />
          <Route path="/app/alunos/:alunoId" element={<div>Ficha aluno</div>} />
        </Routes>
      </MemoryRouter>
    </SensitiveCooldownProvider>,
  )
}

/** Seção de exportação: evita ambiguidade com o campo "Mês" do filtro de cobranças. */
function exportCard(): HTMLElement {
  const heading = screen.getByRole('heading', { name: 'Baixar planilha de cobranças pagas' })
  return heading.closest('section') as HTMLElement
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
  it('lista cobranças na aba Em aberto (padrão) e aplica filtros por mês e nome', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse((path.split('mes=')[1]?.split('&')[0]) ?? '2026-05'))
      return Promise.resolve(pageResponse([cobrancaPendente]))
    })

    renderPage()

    expect((await screen.findAllByText('R$ 150,50')).length).toBeGreaterThan(0)
    expect(screen.getByText('Ana Silva')).toBeInTheDocument()
    expect(screen.getByText('Violão')).toBeInTheDocument()
    expect(screen.getAllByText('Em atraso').length).toBeGreaterThan(0)
    expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas?status=PENDENTE&page=0&size=20')

    fireEvent.change(screen.getByLabelText('Mês'), { target: { value: '2026-05' } })
    await user.type(screen.getByLabelText('Buscar por nome do aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith('/cobrancas?mes=2026-05&status=PENDENTE&alunoNome=Ana&page=0&size=20')
    })
  })

  it('troca abas (Pagas/Canceladas) e aplica status correspondente', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      if (typeof path === 'string' && path.includes('status=PAGO')) return Promise.resolve(pageResponse([cobrancaPaga]))
      if (typeof path === 'string' && path.includes('status=CANCELADO')) return Promise.resolve(pageResponse([]))
      return Promise.resolve(pageResponse([cobrancaPendente]))
    })

    renderPage()
    await screen.findByText('Ana Silva')

    await user.click(screen.getByRole('tab', { name: 'Pagas' }))
    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith('/cobrancas?status=PAGO&page=0&size=20')
    })

    await user.click(screen.getByRole('tab', { name: 'Canceladas' }))
    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith('/cobrancas?status=CANCELADO&page=0&size=20')
    })
  })

  it('registra baixa com contexto completo e envia payload correto', async () => {
    const user = userEvent.setup()
    let current = [cobrancaPendente]
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse(current))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        current = [{ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: 'PIX' }]
        return Promise.resolve(current[0])
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Registrar pagamento da cobrança de Ana Silva' }))

    const dialog = screen.getByRole('dialog', { name: /Registrar pagamento da cobran/i })
    expect(within(dialog).getByText('Ana Silva')).toBeInTheDocument()
    expect(within(dialog).getByText('Violão')).toBeInTheDocument()
    expect(within(dialog).getByText('01/05/2026 a 31/05/2026')).toBeInTheDocument()
    expect(within(dialog).getByText('R$ 150,50')).toBeInTheDocument()

    fireEvent.change(within(dialog).getByLabelText('Data de recebimento'), { target: { value: '2026-05-12' } })
    await user.type(within(dialog).getByLabelText('Forma de pagamento (opcional)'), 'PIX')
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar pagamento' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/cobranca-1/baixa', {
        method: 'POST',
        body: JSON.stringify({ recebidoEm: '2026-05-12', formaPagamento: 'PIX' }),
      })
    })
    expect(await screen.findByText('Pagamento registrado.')).toBeInTheDocument()
  })

  it('mostra erro 409 ao baixar cobrança em conflito e não anuncia sucesso', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Cobrança não está pendente.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Registrar pagamento da cobrança de Ana Silva' }))
    const dialog = screen.getByRole('dialog', { name: /Registrar pagamento da cobran/i })
    fireEvent.change(within(dialog).getByLabelText('Data de recebimento'), { target: { value: '2026-05-12' } })
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar pagamento' }))

    expect(await screen.findByText('Cobrança não está pendente.')).toBeInTheDocument()
    expect(screen.queryByText('Pagamento registrado.')).not.toBeInTheDocument()
  })

  it('cancela cobrança pendente com contexto e aviso', async () => {
    const user = userEvent.setup()
    let calls = 0
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      if (path.startsWith('/cobrancas?') && !init) {
        calls += 1
        return Promise.resolve(pageResponse(calls === 1 ? [cobrancaPendente] : [{ ...cobrancaPendente, status: 'CANCELADO', situacao: 'CANCELADO' }]))
      }
      if (path === '/cobrancas/cobranca-1/cancelamento' && init?.method === 'POST') return Promise.resolve(undefined)
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Cancelar cobrança de Ana Silva' }))
    const dialog = screen.getByRole('alertdialog', { name: /Confirmar cancelamento de cobran/i })
    expect(within(dialog).getByText('Ana Silva')).toBeInTheDocument()
    expect(within(dialog).getByText('Violão')).toBeInTheDocument()
    expect(within(dialog).getByText(/contratação mensal ativa/i)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cancelamento' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/cobranca-1/cancelamento', { method: 'POST' })
    })
    expect(await screen.findByText('Cobrança cancelada com sucesso.')).toBeInTheDocument()
  })

  it('mostra erro 409 no cancelamento e não anuncia sucesso', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/cancelamento' && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Conflict'), { status: 409, problem: { title: 'Conflict', detail: 'Cobrança não pode ser cancelada.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Cancelar cobrança de Ana Silva' }))
    const dialog = screen.getByRole('alertdialog', { name: /Confirmar cancelamento de cobran/i })
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cancelamento' }))

    expect(await screen.findByText('Cobrança não pode ser cancelada.')).toBeInTheDocument()
    expect(screen.queryByText('Cobrança cancelada com sucesso.')).not.toBeInTheDocument()
  })

  it('exporta CSV mensal com senha N3 e só anuncia sucesso após download', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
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
    fireEvent.change(screen.getByLabelText('Mês'), { target: { value: '2026-05' } })
    await user.click(screen.getByRole('button', { name: 'Baixar planilha do mês' }))
    expect(within(exportCard()).getByLabelText('Mês')).toHaveValue('2026-05')
    await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))
    expect(await screen.findByText('Informe sua senha para confirmar a exportação.')).toBeInTheDocument()
    expect(mockApiDownload).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Senha atual'), 'senha-segura')
    await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))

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
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      return Promise.resolve(pageResponse([]))
    })
    mockApiDownload.mockRejectedValueOnce(Object.assign(new Error('Forbidden'), { status: 403, problem: { title: 'Forbidden', detail: 'Senha inválida.' } }))

    renderPage()
    await screen.findByText('Nenhuma cobrança encontrada')
    await user.click(screen.getByRole('button', { name: 'Baixar planilha do mês' }))
    fireEvent.change(within(exportCard()).getByLabelText('Mês'), { target: { value: '2026-05' } })
    await user.type(screen.getByLabelText('Senha atual'), 'errada')
    await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))

    expect(await screen.findByText('Senha inválida.')).toBeInTheDocument()
    expect(screen.queryByText('Exportação concluída. Verifique o arquivo baixado.')).not.toBeInTheDocument()
  })

  it('envia formaPagamento null quando campo fica vazio na baixa', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      if (path.startsWith('/cobrancas?') && !init) return Promise.resolve(pageResponse([cobrancaPendente]))
      if (path === '/cobrancas/cobranca-1/baixa' && init?.method === 'POST') return Promise.resolve({ ...cobrancaPendente, status: 'PAGO', situacao: 'PAGO', recebidoEm: '2026-05-12', formaPagamento: null })
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await user.click(screen.getByRole('button', { name: 'Registrar pagamento da cobrança de Ana Silva' }))
    const dialog = screen.getByRole('dialog', { name: /Registrar pagamento da cobran/i })
    fireEvent.change(within(dialog).getByLabelText('Data de recebimento'), { target: { value: '2026-05-12' } })
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar pagamento' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('/cobrancas/cobranca-1/baixa', {
        method: 'POST',
        body: JSON.stringify({ recebidoEm: '2026-05-12', formaPagamento: null }),
      })
    })
  })

  it('busca por nome do aluno e pagina', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      if (path.startsWith('/cobrancas?')) {
        return Promise.resolve({ content: [cobrancaPendente], page: path.includes('page=1') ? 1 : 0, size: 20, totalElements: 21, totalPages: 2, first: !path.includes('page=1'), last: path.includes('page=1') })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderPage()
    await screen.findAllByText('R$ 150,50')
    await user.type(screen.getByLabelText('Buscar por nome do aluno'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith('/cobrancas?status=PENDENTE&alunoNome=Ana&page=0&size=20')
    })

    await user.click(screen.getByRole('button', { name: 'Próxima' }))
    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenLastCalledWith('/cobrancas?status=PENDENTE&alunoNome=Ana&page=1&size=20')
    })
  })

  it('trata erro 429 na exportação sem anunciar sucesso', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (typeof path === 'string' && path.startsWith('/cobrancas/resumo?')) return Promise.resolve(resumoResponse('2026-05'))
      return Promise.resolve(pageResponse([]))
    })
    mockApiDownload.mockRejectedValueOnce(Object.assign(new Error('Too Many Requests'), { status: 429, problem: { title: 'Too Many Requests', detail: 'Muitas tentativas. Tente novamente mais tarde.' } }))

    renderPage()
    await screen.findByText('Nenhuma cobrança encontrada')
    await user.click(screen.getByRole('button', { name: 'Baixar planilha do mês' }))
    fireEvent.change(within(exportCard()).getByLabelText('Mês'), { target: { value: '2026-05' } })
    await user.type(screen.getByLabelText('Senha atual'), 'senha-segura')
    await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))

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
    expect(screen.getByText('Conta todos os meses, não só o escolhido.')).toBeInTheDocument()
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
    expect((await screen.findAllByText('0 cobranças')).length).toBeGreaterThanOrEqual(3)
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
})
