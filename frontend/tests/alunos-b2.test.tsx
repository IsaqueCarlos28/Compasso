import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlunoDetailPage } from '../src/features/alunos'

const mockApiRequest = vi.fn()
vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
}))

const alunoId = '11111111-1111-1111-1111-111111111111'
const aluno = {
  id: alunoId,
  nome: 'Ana Souza',
  telefone: '11999990000',
  email: 'ana@example.invalid',
  dataNascimento: '2000-05-10',
  observacoes: null,
  responsavelLegal: null,
  ativo: true,
}

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={[`/app/alunos/${alunoId}`]}>
      <Routes>
        <Route path="/app/alunos/:alunoId" element={<AlunoDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => { mockApiRequest.mockReset() })
afterEach(() => { cleanup() })

describe('B2 Alunos - histórico, cobranças e planos', () => {
  it('carrega histórico paginado', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path.startsWith(`/alunos/${alunoId}/historico-aulas`)) {
        return Promise.resolve({ content: [{ id: 'a1', alunoId, modalidadeId: 'm1', inicioEm: '2026-05-01T10:00:00Z', fimEm: '2026-05-01T11:00:00Z', status: 'DADA', observacoes: 'Boa aula' }], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    expect(await screen.findByText('Ana Souza')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Histórico de aulas' }))
    expect(await screen.findByText('Boa aula')).toBeInTheDocument()
    expect(screen.getByText('Dada')).toBeInTheDocument()
  })

  it('bloqueia novo plano para aluno inativo e mostra planos encerrados sem reativar', async () => {
    const user = userEvent.setup()
    const inativo = { ...aluno, ativo: false }
    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(inativo)
      if (path === `/alunos/${alunoId}/planos`) return Promise.resolve([{ id: 'p1', alunoId, modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 100, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ENCERRADO', encerradoEm: '2026-02-01' }])
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    expect(await screen.findByText(/Encerrado em/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reativar' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar contratação' })).toBeDisabled()
  })

  it('cria plano mensal com campos condicionais', async () => {
    const user = userEvent.setup()
    const planos: Array<Record<string, unknown>> = []
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path === '/professor/modalidades') {
        return Promise.resolve([{ id: 'm1', nome: 'Violão', descricao: null, valorReferencia: 80, frequenciaCobrancaPadrao: 'MENSAL', duracaoMinutos: 60, ativa: true }])
      }
      if (path === `/alunos/${alunoId}/planos` && !init) return Promise.resolve(planos)
      if (path === `/alunos/${alunoId}/planos` && init?.method === 'POST') {
        const body = JSON.parse(String(init.body))
        const created = { id: 'p1', alunoId, ...body, status: 'ATIVO', encerradoEm: null }
        planos.push(created)
        return Promise.resolve(created)
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    await user.click(await screen.findByRole('button', { name: 'Criar contratação' }))
    await user.selectOptions(await screen.findByLabelText('Modalidade'), 'm1')
    // Defaults da modalidade preenchem duração e frequência; valor permanece editável.
    expect(screen.getByLabelText('Duração (minutos)')).toHaveValue('60')
    await user.clear(screen.getByLabelText('Valor'))
    await user.type(screen.getByLabelText('Valor'), '150')
    await user.type(screen.getByLabelText('Início'), '2026-01-01')
    await user.type(screen.getByLabelText('Dia de vencimento (1-28)'), '10')
    await user.click(screen.getByRole('button', { name: 'Criar contratação' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(`/alunos/${alunoId}/planos`, expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 150, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null }),
      }))
    })
    expect(await screen.findByText('Contratação criada.')).toBeInTheDocument()
  })

  it('trata frequência padrão da modalidade em minúsculas e envia o enum do contrato', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path === '/professor/modalidades') {
        return Promise.resolve([
          { id: 'm1', nome: 'Violão', descricao: null, valorReferencia: 250, frequenciaCobrancaPadrao: 'mensal', duracaoMinutos: 60, ativa: true },
          { id: 'm2', nome: 'Teoria', descricao: null, valorReferencia: 40, frequenciaCobrancaPadrao: 'por_aula', duracaoMinutos: 45, ativa: true },
        ])
      }
      if (path === `/alunos/${alunoId}/planos` && !init) return Promise.resolve([])
      if (path === `/alunos/${alunoId}/planos` && init?.method === 'POST') {
        return Promise.resolve({ id: 'p1', alunoId, ...JSON.parse(String(init.body)), status: 'ATIVO', encerradoEm: null })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    await user.click(await screen.findByRole('button', { name: 'Criar contratação' }))

    // por_aula: mostra "Dias para vencer", nunca "Dia de vencimento".
    await user.selectOptions(await screen.findByLabelText('Modalidade'), 'm2')
    expect(screen.getByLabelText('Frequência de cobrança')).toHaveValue('POR_AULA')
    expect(screen.getByLabelText('Dias para vencer')).toBeInTheDocument()

    // mensal: o select e o campo condicional precisam concordar com o enum.
    await user.selectOptions(screen.getByLabelText('Modalidade'), 'm1')
    expect(screen.getByLabelText('Frequência de cobrança')).toHaveValue('MENSAL')
    expect(screen.getByLabelText('Dia de vencimento (1-28)')).toBeInTheDocument()
    expect(screen.queryByLabelText('Dias para vencer')).not.toBeInTheDocument()

    // O valor sugerido só preenche campo vazio; aqui o professor define o valor acordado.
    await user.clear(screen.getByLabelText('Valor'))
    await user.type(screen.getByLabelText('Valor'), '250')
    fireEvent.change(screen.getByLabelText('Início'), { target: { value: '2027-01-01' } })
    await user.type(screen.getByLabelText('Dia de vencimento (1-28)'), '10')
    await user.click(screen.getByRole('button', { name: 'Criar contratação' }))

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(`/alunos/${alunoId}/planos`, expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 250, duracaoMinutos: 60, inicioEm: '2027-01-01', diaVencimento: 10, prazoVencimentoDias: null }),
      }))
    })
  })

  it('não envia contratação com valor fora do limite do backend nem data com ano de 5 dígitos', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path === '/professor/modalidades') {
        return Promise.resolve([{ id: 'm1', nome: 'Violão', descricao: null, valorReferencia: 80, frequenciaCobrancaPadrao: 'MENSAL', duracaoMinutos: 60, ativa: true }])
      }
      if (path === `/alunos/${alunoId}/planos` && !init) return Promise.resolve([])
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    await user.click(await screen.findByRole('button', { name: 'Criar contratação' }))
    await user.selectOptions(await screen.findByLabelText('Modalidade'), 'm1')
    await user.type(screen.getByLabelText('Dia de vencimento (1-28)'), '10')

    // Valor com 3 casas decimais.
    await user.clear(screen.getByLabelText('Valor'))
    await user.type(screen.getByLabelText('Valor'), '49,999')
    fireEvent.change(screen.getByLabelText('Início'), { target: { value: '2026-01-01' } })
    await user.click(screen.getByRole('button', { name: 'Criar contratação' }))
    expect(await screen.findByText('Informe o valor com no máximo 8 dígitos e 2 casas decimais.')).toBeInTheDocument()

    // Valor corrigido, mas ano com 5 dígitos.
    await user.clear(screen.getByLabelText('Valor'))
    await user.type(screen.getByLabelText('Valor'), '49,99')
    fireEvent.change(screen.getByLabelText('Início'), { target: { value: '20260-01-01' } })
    await user.click(screen.getByRole('button', { name: 'Criar contratação' }))
    expect(await screen.findByText('Informe uma data de início válida, com ano de 4 dígitos.')).toBeInTheDocument()

    const posts = mockApiRequest.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'POST')
    expect(posts).toHaveLength(0)
  })

  it('mostra erro 409 ao editar plano após primeira cobrança', async () => {
    const user = userEvent.setup()
    const plano = { id: 'p1', alunoId, modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 100, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path === `/alunos/${alunoId}/planos` && !init) return Promise.resolve([plano])
      if (path === `/planos/p1` && init?.method === 'PATCH') {
        return Promise.reject(Object.assign(new Error('Conflito'), { status: 409, problem: { title: 'Conflict', detail: 'Plano não pode ser alterado após primeira cobrança.' } }))
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    await user.clear(screen.getByLabelText('Valor'))
    await user.type(screen.getByLabelText('Valor'), '120')
    await user.click(screen.getByRole('button', { name: 'Salvar contratação' }))
    expect(await screen.findByText('Plano não pode ser alterado após primeira cobrança.')).toBeInTheDocument()
  })

  it('encerra plano com confirmação acessível e gerencia foco', async () => {
    const user = userEvent.setup()
    let closed = false
    const planos = [{ id: 'p1', alunoId, modalidadeId: 'm1', frequenciaCobranca: 'MENSAL', valor: 100, duracaoMinutos: 60, inicioEm: '2026-01-01', diaVencimento: 10, prazoVencimentoDias: null, status: 'ATIVO', encerradoEm: null }]
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path === `/alunos/${alunoId}/planos` && !init) return Promise.resolve(closed ? [{ ...planos[0], status: 'ENCERRADO', encerradoEm: '2026-05-20' }] : planos)
      if (path === `/planos/p1/encerramento` && init?.method === 'POST') {
        closed = true
        return Promise.resolve(undefined)
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    const encerrarBtn = await screen.findByRole('button', { name: 'Encerrar' })
    await user.click(encerrarBtn)

    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveAttribute('aria-labelledby')
    expect(dialog).toHaveAttribute('aria-describedby')
    await waitFor(() => expect(dialog).toHaveFocus())

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Encerrar' })).toHaveFocus())

    await user.click(screen.getByRole('button', { name: 'Encerrar' }))
    await screen.findByRole('alertdialog')
    await user.click(screen.getByRole('button', { name: 'Confirmar encerramento' }))

    expect(await screen.findByText('Contratação encerrada.')).toBeInTheDocument()
    expect(closed).toBe(true)
    expect(screen.queryByRole('button', { name: 'Encerrar' })).not.toBeInTheDocument()
    await waitFor(() => expect(document.getElementById('aluno-planos-section')).toHaveFocus())
  })

  it('traduz situação EM_ATRASO na lista de cobranças', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path.startsWith('/cobrancas?')) {
        return Promise.resolve({
          content: [{ id: 'c1', alunoId, planoId: 'p1', aulaId: null, valor: 100, periodoInicio: '2026-05-01', periodoFim: '2026-05-31', vencimentoEm: '2026-05-10', status: 'PENDENTE', situacao: 'EM_ATRASO', recebidoEm: null, formaPagamento: null }],
          page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true,
        })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('tab', { name: 'Cobranças' }))
    expect(await screen.findByText('Em atraso')).toBeInTheDocument()
  })

  it('usa ARIA de tabs e reseta edição ao trocar aba', async () => {
    const user = userEvent.setup()
    mockApiRequest.mockImplementation((path: string) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path.startsWith(`/alunos/${alunoId}/historico-aulas`)) {
        return Promise.resolve({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, first: true, last: true })
      }
      return Promise.reject(new Error('unexpected ' + path))
    })

    renderDetail()
    await screen.findByText('Ana Souza')
    const dadosTab = screen.getByRole('tab', { name: 'Dados do aluno' })
    expect(dadosTab).toHaveAttribute('aria-selected', 'true')
    expect(dadosTab).toHaveAttribute('aria-controls', 'aluno-panel-dados')
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'aluno-tab-dados')

    await user.click(screen.getByRole('button', { name: 'Editar' }))
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Histórico de aulas' }))
    await screen.findByText('Sem histórico')
    await user.click(screen.getByRole('tab', { name: 'Dados do aluno' }))
    expect(screen.queryByRole('button', { name: 'Salvar alterações' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()
  })
})

describe('B2 Alunos - cobranças previstas após criar contratação', () => {
  const previstas = [
    { periodoInicio: '2026-03-10', periodoFim: '2026-04-09', vencimentoEm: '2026-03-10', valor: 150 },
    { periodoInicio: '2026-04-10', periodoFim: '2026-05-09', vencimentoEm: '2026-04-10', valor: 150 },
  ]
  const paginaVazia = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, first: true, last: true }

  function mockApi(opcoes: { frequenciaPadrao: 'MENSAL' | 'POR_AULA'; previsao: 'ok' | 'vazia' | 'erro' }) {
    const planos: Array<Record<string, unknown>> = []
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${alunoId}`) return Promise.resolve(aluno)
      if (path === '/professor/modalidades') {
        return Promise.resolve([{ id: 'm1', nome: 'Violão', descricao: null, valorReferencia: 150, frequenciaCobrancaPadrao: opcoes.frequenciaPadrao, duracaoMinutos: 60, ativa: true }])
      }
      if (path === `/alunos/${alunoId}/planos` && !init) return Promise.resolve(planos)
      if (path === `/alunos/${alunoId}/planos` && init?.method === 'POST') {
        const body = JSON.parse(String(init.body))
        const created = { id: 'p1', alunoId, ...body, status: 'ATIVO', encerradoEm: null }
        planos.push(created)
        return Promise.resolve(created)
      }
      if (path.startsWith('/planos/p1/cobrancas-previstas')) {
        if (opcoes.previsao === 'erro') return Promise.reject(new Error('falha na previsão'))
        return Promise.resolve(opcoes.previsao === 'ok' ? previstas : [])
      }
      if (path.startsWith('/cobrancas?')) return Promise.resolve(paginaVazia)
      return Promise.reject(new Error('unexpected ' + path))
    })
  }

  async function criarContratacao(user: ReturnType<typeof userEvent.setup>, frequencia: 'MENSAL' | 'POR_AULA') {
    renderDetail()
    await screen.findByText('Ana Souza')
    await user.click(screen.getByRole('tab', { name: 'Contratações' }))
    await user.click(await screen.findByRole('button', { name: 'Criar contratação' }))
    await user.selectOptions(await screen.findByLabelText('Modalidade'), 'm1')
    await user.type(screen.getByLabelText('Início'), '2026-03-10')
    if (frequencia === 'MENSAL') {
      await user.type(screen.getByLabelText('Dia de vencimento (1-28)'), '10')
    }
    await user.click(screen.getByRole('button', { name: 'Criar contratação' }))
  }

  it('mensal com cobrança prevista: avisa que ainda não foi gerada e leva à aba Cobranças', async () => {
    const user = userEvent.setup()
    mockApi({ frequenciaPadrao: 'MENSAL', previsao: 'ok' })

    await criarContratacao(user, 'MENSAL')

    expect(await screen.findByText(/As próximas cobranças aparecem como previstas/)).toBeInTheDocument()
    expect(screen.getByText(/Elas ainda não foram geradas/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver cobranças' }))

    expect(screen.getByRole('tab', { name: 'Cobranças' })).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByText(/Estas cobranças ainda não foram geradas/)).toBeInTheDocument()
    expect(screen.getByText('Cobranças previstas — Violão')).toBeInTheDocument()
    expect(screen.getAllByText('10/03/2026').length).toBeGreaterThan(0)
    expect(screen.getByText('Este aluno ainda não possui cobranças registradas.')).toBeInTheDocument()
    expect(mockApiRequest).toHaveBeenCalledWith('/planos/p1/cobrancas-previstas?quantidade=3')
    expect(screen.queryByRole('button', { name: 'Registrar pagamento' })).not.toBeInTheDocument()
  })

  it('por aula: não promete cobrança nem mostra o botão e nem consulta a previsão', async () => {
    const user = userEvent.setup()
    mockApi({ frequenciaPadrao: 'POR_AULA', previsao: 'ok' })

    await criarContratacao(user, 'POR_AULA')

    expect(await screen.findByText(/A cobrança será criada quando você agendar cada aula/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver cobranças' })).not.toBeInTheDocument()
    expect(mockApiRequest).not.toHaveBeenCalledWith(expect.stringContaining('cobrancas-previstas'))
  })

  it('mensal sem cobrança prevista: só confirma a criação, sem botão', async () => {
    const user = userEvent.setup()
    mockApi({ frequenciaPadrao: 'MENSAL', previsao: 'vazia' })

    await criarContratacao(user, 'MENSAL')

    expect(await screen.findByText('Contratação criada.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver cobranças' })).not.toBeInTheDocument()
  })

  it('falha ao consultar a previsão não desfaz o sucesso da criação', async () => {
    const user = userEvent.setup()
    mockApi({ frequenciaPadrao: 'MENSAL', previsao: 'erro' })

    await criarContratacao(user, 'MENSAL')

    expect(await screen.findByText('Contratação criada.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver cobranças' })).not.toBeInTheDocument()
    expect(screen.queryByText('Não foi possível criar a contratação. Tente novamente.')).not.toBeInTheDocument()
  })
})
