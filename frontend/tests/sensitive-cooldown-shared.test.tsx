import { useEffect } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within, type RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SensitiveCooldownProvider } from '../src/app/providers/SensitiveCooldownProvider'
import { useSensitiveCooldown, type SensitiveCooldownContextValue } from '../src/app/providers/sensitiveCooldownContext'
import { SessionContext, type SessionContextValue } from '../src/app/providers/sessionContext'
import { AccountPage } from '../src/pages/account/AccountPage'
import { AlunoLifecycleSection } from '../src/features/alunos/components/AlunoLifecycleSection'
import { FinanceiroPage } from '../src/features/financeiro'

const ALUNO_ID = '11111111-1111-1111-1111-111111111111'
const ALUNO_INATIVO_ID = '22222222-2222-2222-2222-222222222222'
const USUARIO_A = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor-a@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}
const USUARIO_B = { ...USUARIO_A, id: '019b9f2d-0000-7000-8000-000000000002', email: 'professor-b@exemplo.test' }

const aluno = {
  id: ALUNO_ID,
  nome: 'Ana Souza',
  telefone: '11999990000',
  email: 'ana@example.invalid',
  dataNascimento: '2000-05-10',
  observacoes: 'Observação',
  responsavelLegal: null,
  ativo: true,
}

const alunoInativo = {
  ...aluno,
  id: ALUNO_INATIVO_ID,
  nome: 'Bia Souza',
  email: 'bia@example.invalid',
  ativo: false,
}

type FetchHandler = (url: string, init?: RequestInit) => Response | Promise<Response>
let handler: FetchHandler
let fetchMock: ReturnType<typeof vi.fn>

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function paginaVazia() {
  return jsonResponse({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, first: true, last: true })
}

function resumoVazio() {
  return jsonResponse({
    mes: '2026-05',
    totalRecebido: 0,
    distribuicaoVencimento: {
      pago: { quantidade: 0, valorTotal: 0 },
      pendente: { quantidade: 0, valorTotal: 0 },
      emAtraso: { quantidade: 0, valorTotal: 0 },
    },
    quantidadeCobrancasEmAtraso: 0,
  })
}

function rateLimitResponse(seconds: string | null, code = 'SENSITIVE_REAUTH_LOCKED') {
  const headers: Record<string, string> = { 'Content-Type': 'application/problem+json' }
  if (seconds !== null) headers['Retry-After'] = seconds
  return new Response(
    JSON.stringify({ title: 'Too Many Requests', status: 429, code }),
    { status: 429, headers },
  )
}

function setHandler(next: FetchHandler) {
  handler = next
}

const defaultHandler: FetchHandler = (url) => {
  if (url.endsWith('/auth/me')) return jsonResponse(USUARIO_A)
  if (url.includes('/cobrancas/resumo?')) return resumoVazio()
  if (url.includes('/cobrancas?')) return paginaVazia()
  return new Response(null, { status: 404 })
}

function sessionFor(user: typeof USUARIO_A | null): SessionContextValue {
  return {
    status: user ? 'authenticated' : 'anonymous',
    user,
    error: null,
    refresh: vi.fn(async () => user),
    logout: vi.fn(async () => {}),
    clearSession: vi.fn(),
  }
}

interface HarnessProps {
  user?: typeof USUARIO_A | null
  showAluno?: boolean
  showAlunoInativo?: boolean
  showFinanceiro?: boolean
}

let cooldownCapturado: SensitiveCooldownContextValue | null = null

function CapturarCooldown() {
  const cooldown = useSensitiveCooldown()
  useEffect(() => {
    cooldownCapturado = cooldown
  }, [cooldown])
  return null
}

function Harness({ user = USUARIO_A, showAluno = true, showAlunoInativo = false, showFinanceiro = true }: HarnessProps) {
  return (
    <MemoryRouter>
      <SessionContext.Provider value={sessionFor(user)}>
        <SensitiveCooldownProvider>
          <CapturarCooldown />
          <AccountPage />
          {showAluno ? (
            <div role="group" aria-label="Aluno ativo">
              <AlunoLifecycleSection aluno={aluno} onRefresh={vi.fn()} />
            </div>
          ) : null}
          {showAlunoInativo ? (
            <div role="group" aria-label="Aluno inativo">
              <AlunoLifecycleSection aluno={alunoInativo} onRefresh={vi.fn()} />
            </div>
          ) : null}
          {showFinanceiro ? <FinanceiroPage /> : null}
        </SensitiveCooldownProvider>
      </SessionContext.Provider>
    </MemoryRouter>
  )
}

function renderHarness(props: HarnessProps = {}): RenderResult {
  return render(<Harness {...props} />)
}

function cardByHeading(name: RegExp) {
  return screen.getByRole('heading', { name }).closest('section') as HTMLElement
}

function accountExportButton() {
  return within(cardByHeading(/exportação de dados da conta/i)).getByRole('button', {
    name: /exportar dados|aguarde para tentar novamente/i,
  })
}

function alunoExportButton() {
  return within(cardByHeading(/privacidade e ações importantes/i)).getByRole('button', { name: /exportar dados/i })
}

async function expectMensagemCooldown(segundos: number) {
  const mensagens = await screen.findAllByText(new RegExp(`tente novamente em ${segundos} segundos`, 'i'))
  expect(mensagens.length).toBeGreaterThan(0)
}

function expectCooldownConta(minimo = 2) {
  const botoes = screen.getAllByRole('button', { name: /aguarde para tentar novamente/i })
  expect(botoes.length).toBeGreaterThanOrEqual(minimo)
  botoes.forEach((botao) => expect(botao).toBeDisabled())
}

function expectCooldownGlobal(minimo = 2) {
  expectCooldownConta(minimo)
  // Operações cobertas pelo limitador sensível.
  expect(alunoExportButton()).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Baixar planilha do mês' })).toBeDisabled()
  const confirmarAnonimizacao = screen.queryByRole('button', { name: /confirmar anonimização/i })
  if (confirmarAnonimizacao) expect(confirmarAnonimizacao).toBeDisabled()
  const exportarCsv = screen.queryByRole('button', { name: 'Baixar planilha (CSV)' })
  if (exportarCsv) expect(exportarCsv).toBeDisabled()

  // Operações não cobertas continuam disponíveis durante o cooldown.
  expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
  expect(screen.getByRole('button', { name: /anonimizar aluno/i })).not.toBeDisabled()
}

async function submitAccountExport(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getAllByLabelText(/senha atual/i)[0]!, 'SenhaCorreta1')
  await user.click(accountExportButton())
}

async function submitAlunoExport(user: ReturnType<typeof userEvent.setup>) {
  await user.click(alunoExportButton())
  await user.type(screen.getAllByLabelText(/senha atual/i)[2]!, 'SenhaCorreta1')
  await user.click(screen.getByRole('button', { name: 'Baixar planilha (CSV)' }))
}

async function abrirEEnviarAnonimizacao(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /anonimizar aluno/i }))
  const form = await screen.findByRole('form', { name: /confirmação de anonimização/i })
  await user.type(within(form).getByLabelText(/senha atual/i), 'SenhaCorreta1')
  await user.click(within(form).getByRole('checkbox'))
  await user.click(within(form).getByRole('button', { name: /confirmar anonimização/i }))
  return form
}

function callsTo(pathFragment: string, method = 'POST') {
  return fetchMock.mock.calls.filter(([input, init]) => String(input).includes(pathFragment) && (init as RequestInit | undefined)?.method === method)
}

beforeEach(() => {
  cooldownCapturado = null
  handler = defaultHandler
  fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    return Promise.resolve(handler(url, init))
  })
  vi.stubGlobal('fetch', fetchMock)
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('Cooldown sensível compartilhado entre conta, alunos e financeiro', () => {
  it('A — 429 na exportação da conta bloqueia conta, alunos e financeiro até a expiração', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    setHandler((url, init) => {
      if (url.includes('/account/exportacao') && init?.method === 'POST') return rateLimitResponse('5')
      return defaultHandler(url, init)
    })

    renderHarness()
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    await submitAccountExport(user)

    await expectMensagemCooldown(5)
    expectCooldownGlobal()
    expect(callsTo('/account/exportacao')).toHaveLength(1)

    fireEvent.click(accountExportButton())
    fireEvent.click(alunoExportButton())
    fireEvent.click(screen.getByRole('button', { name: 'Baixar planilha do mês' }))
    expect(callsTo('/account/exportacao')).toHaveLength(1)
    expect(callsTo(`/alunos/${ALUNO_ID}/exportacao`)).toHaveLength(0)
    expect(callsTo('/cobrancas/exportacao')).toHaveLength(0)

    act(() => { vi.advanceTimersByTime(2000) })
    expectCooldownGlobal()
    act(() => { vi.advanceTimersByTime(3000) })
    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: /aguarde para tentar novamente/i })).toHaveLength(0)
      expect(screen.getByRole('button', { name: 'Baixar planilha do mês' })).not.toBeDisabled()
      expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    })
  })

  it('B — 429 na exportação individual do aluno bloqueia conta, alunos e financeiro', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    setHandler((url, init) => {
      if (url.includes(`/alunos/${ALUNO_ID}/exportacao`) && init?.method === 'POST') return rateLimitResponse('4')
      return defaultHandler(url, init)
    })

    renderHarness()
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    await submitAlunoExport(user)

    await expectMensagemCooldown(4)
    expectCooldownGlobal()
    expect(callsTo(`/alunos/${ALUNO_ID}/exportacao`)).toHaveLength(1)

    fireEvent.click(accountExportButton())
    expect(callsTo('/account/exportacao')).toHaveLength(0)
    expect(callsTo('/account/encerramento')).toHaveLength(0)
    expect(callsTo(`/alunos/${ALUNO_ID}/exportacao`)).toHaveLength(1)

    act(() => { vi.advanceTimersByTime(4000) })
    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: /aguarde para tentar novamente/i })).toHaveLength(0)
    })
  })

  it('B2 — 429 sensível na exportação de cobranças bloqueia conta e alunos', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    setHandler((url, init) => {
      if (url.includes('/cobrancas/exportacao') && init?.method === 'POST') return rateLimitResponse('3')
      return defaultHandler(url, init)
    })

    renderHarness()
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    await user.click(screen.getByRole('button', { name: 'Baixar planilha do mês' }))
    const cardExportacao = screen.getByRole('heading', { name: /planilha de cobranças pagas/i }).closest('section')!
    await user.type(within(cardExportacao).getByLabelText(/senha atual/i), 'SenhaCorreta1')
    await user.click(within(cardExportacao).getByRole('button', { name: 'Baixar planilha (CSV)' }))

    await expectMensagemCooldown(3)
    expectCooldownGlobal()
    expect(callsTo('/cobrancas/exportacao')).toHaveLength(1)
  })

  it('C — 429 com outro código exibe mensagem sem ativar o cooldown global', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    setHandler((url, init) => {
      if (url.includes('/account/exportacao') && init?.method === 'POST') return rateLimitResponse('10', 'ACCOUNT_LOCKED')
      return defaultHandler(url, init)
    })

    renderHarness()
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    await submitAccountExport(user)

    await expectMensagemCooldown(10)
    expect(screen.queryAllByRole('button', { name: /aguarde para tentar novamente/i })).toHaveLength(0)
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    expect(alunoExportButton()).not.toBeDisabled()
    expect(screen.getByRole('button', { name: 'Baixar planilha do mês' })).not.toBeDisabled()
  })

  it('D — prazo maior vence quando a segunda resposta 429 é mais longa', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let resolveExport!: (response: Response) => void
    let resolveEncerramento!: (response: Response) => void
    const exportPromise = new Promise<Response>((resolve) => { resolveExport = resolve })
    const encerramentoPromise = new Promise<Response>((resolve) => { resolveEncerramento = resolve })
    setHandler((url, init) => {
      if (url.includes('/account/exportacao') && init?.method === 'POST') return exportPromise
      if (url.includes('/account/encerramento') && init?.method === 'POST') return encerramentoPromise
      return defaultHandler(url, init)
    })

    renderHarness()
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    await submitAccountExport(user)
    await user.type(screen.getAllByLabelText(/senha atual/i)[1]!, 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /encerrar conta/i }))

    resolveExport(rateLimitResponse('5'))
    await expectMensagemCooldown(5)
    resolveEncerramento(rateLimitResponse('10'))
    await expectMensagemCooldown(10)
    expectCooldownGlobal()

    act(() => { vi.advanceTimersByTime(5000) })
    expectCooldownGlobal()
    act(() => { vi.advanceTimersByTime(5000) })
    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: /aguarde para tentar novamente/i })).toHaveLength(0)
    })
  })

  it('D2 — resposta posterior com prazo menor não reduz o bloqueio mais longo', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    setHandler((url, init) => {
      if (url.includes('/account/exportacao') && init?.method === 'POST') return rateLimitResponse('10')
      return defaultHandler(url, init)
    })

    renderHarness()
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    await submitAccountExport(user)
    await expectMensagemCooldown(10)
    expectCooldownGlobal()

    // Uma resposta atrasada de outro módulo tenta reduzir o prazo vigente.
    act(() => { cooldownCapturado!.ativarCooldownSensivel(5) })
    expect(screen.getAllByText(/tente novamente em 10 segundos/i).length).toBeGreaterThan(0)
    expect(screen.queryAllByText(/tente novamente em 5 segundos/i)).toHaveLength(0)

    act(() => { vi.advanceTimersByTime(5000) })
    expectCooldownGlobal()
    act(() => { vi.advanceTimersByTime(5000) })
    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: /aguarde para tentar novamente/i })).toHaveLength(0)
    })
  })

  it('E — navegação não limpa o estado; logout/troca de usuário sim e provider limpa o timer', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const realSetInterval = globalThis.setInterval
    const intervals: Array<{ delay: number; id: ReturnType<typeof setInterval> }> = []
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval').mockImplementation((...args: Parameters<typeof setInterval>) => {
      const id = realSetInterval(...args)
      intervals.push({ delay: typeof args[1] === 'number' ? args[1] : 0, id })
      return id
    })
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')

    try {
      setHandler((url, init) => {
        if (url.includes('/account/exportacao') && init?.method === 'POST') return rateLimitResponse('5')
        return defaultHandler(url, init)
      })

      const { rerender } = render(<Harness />)
      await submitAccountExport(user)
      await waitFor(() => { expectCooldownGlobal() })

      // Desmontar consumidores (navegação) não libera o bloqueio global.
      rerender(<Harness showAluno={false} showFinanceiro={false} />)
      expectCooldownConta()

      // Troca de usuário cria uma sessão nova, sem cooldown herdado.
      rerender(<Harness user={USUARIO_B} showAluno={false} showFinanceiro={false} />)
      await waitFor(() => {
        expect(screen.queryAllByRole('button', { name: /aguarde para tentar novamente/i })).toHaveLength(0)
        expect(accountExportButton()).not.toBeDisabled()
      })

      // Bloqueio novo e desmontagem do proprietário do timer.
      await submitAccountExport(user)
      await waitFor(() => { expectCooldownConta() })
      const intervalosDeCooldown = intervals.filter((chamada) => chamada.delay === 1000)
      const cooldownTimer = intervalosDeCooldown[intervalosDeCooldown.length - 1]
      expect(cooldownTimer).toBeDefined()
      rerender(<div />)
      expect(clearIntervalSpy).toHaveBeenCalledWith(cooldownTimer!.id)
    } finally {
      setIntervalSpy.mockRestore()
      clearIntervalSpy.mockRestore()
    }
  })

  it('F — 429 sensível de exportação obsoleta ainda ativa o cooldown global', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let resolveExport!: (response: Response) => void
    const exportPromise = new Promise<Response>((resolve) => { resolveExport = resolve })
    setHandler((url, init) => {
      if (url.includes(`/alunos/${ALUNO_ID}/exportacao`) && init?.method === 'POST') return exportPromise
      return defaultHandler(url, init)
    })

    const { rerender } = renderHarness()
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    await submitAlunoExport(user)

    // A navegação desmonta o aluno antes de a resposta atrasada chegar.
    rerender(<Harness showAluno={false} />)

    resolveExport(rateLimitResponse('5'))
    await expectMensagemCooldown(5)
    expectCooldownConta()
    expect(screen.getByRole('button', { name: 'Baixar planilha do mês' })).toBeDisabled()
    expect(screen.queryByText(/não foi possível exportar os dados do aluno/i)).not.toBeInTheDocument()

    // Ao retornar, o controle sensível já nasce bloqueado e os não cobertos seguem ativos.
    rerender(<Harness showAluno />)
    expect(alunoExportButton()).toBeDisabled()
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: /anonimizar aluno/i })).not.toBeDisabled()
  })

  it('G — 429 sensível de anonimização obsoleta ainda ativa o cooldown global', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let resolveAnonimizacao!: (response: Response) => void
    const anonimizacaoPromise = new Promise<Response>((resolve) => { resolveAnonimizacao = resolve })
    setHandler((url, init) => {
      if (url.includes(`/alunos/${ALUNO_ID}/anonimizacao/previa`)) {
        return jsonResponse({ dadosPessoais: ['nome'], registrosPreservados: ['pagamentos'], totalAulas: 1, totalCobrancas: 1 })
      }
      if (url.includes(`/alunos/${ALUNO_ID}/anonimizacao`) && init?.method === 'POST') return anonimizacaoPromise
      return defaultHandler(url, init)
    })

    const { rerender } = renderHarness()
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    await abrirEEnviarAnonimizacao(user)

    rerender(<Harness showAluno={false} />)

    resolveAnonimizacao(rateLimitResponse('4'))
    await expectMensagemCooldown(4)
    expectCooldownConta()
    expect(screen.getByRole('button', { name: 'Baixar planilha do mês' })).toBeDisabled()
    expect(screen.queryByText(/não foi possível anonimizar o aluno/i)).not.toBeInTheDocument()
  })

  it('H — anonimização como origem bloqueia operações cobertas e preserva inativação/reativação', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let anonimizacaoCalls = 0
    setHandler((url, init) => {
      if (url.includes(`/alunos/${ALUNO_ID}/anonimizacao/previa`)) {
        return jsonResponse({ dadosPessoais: ['nome'], registrosPreservados: ['pagamentos'], totalAulas: 1, totalCobrancas: 1 })
      }
      if (url.includes(`/alunos/${ALUNO_ID}/anonimizacao`) && init?.method === 'POST') {
        anonimizacaoCalls++
        return rateLimitResponse('6')
      }
      if (url.includes(`/alunos/${ALUNO_ID}/inativacao/previa`)) {
        return jsonResponse({ aulasFuturas: 1, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 })
      }
      if (url.includes(`/alunos/${ALUNO_ID}/inativacao`) && init?.method === 'POST') {
        return jsonResponse({ alunoId: ALUNO_ID, aulasCanceladas: 1, cobrancasCanceladas: 0 })
      }
      if (url.includes(`/alunos/${ALUNO_INATIVO_ID}/reativacao`) && init?.method === 'POST') {
        return new Response(null, { status: 204 })
      }
      return defaultHandler(url, init)
    })

    renderHarness({ showAlunoInativo: true })
    await screen.findByRole('heading', { name: /exportação de dados da conta/i })
    const grupoAtivo = screen.getByRole('group', { name: 'Aluno ativo' })
    const grupoInativo = screen.getByRole('group', { name: 'Aluno inativo' })

    await user.click(within(grupoAtivo).getByRole('button', { name: /anonimizar aluno/i }))
    const form = await screen.findByRole('form', { name: /confirmação de anonimização/i })
    await user.type(within(form).getByLabelText(/senha atual/i), 'SenhaCorreta1')
    await user.click(within(form).getByRole('checkbox'))
    await user.click(within(form).getByRole('button', { name: /confirmar anonimização/i }))

    await expectMensagemCooldown(6)
    expect(anonimizacaoCalls).toBe(1)
    expectCooldownConta()

    // Operações cobertas bloqueadas nos três módulos.
    expect(within(grupoAtivo).getByRole('button', { name: /exportar dados/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Baixar planilha do mês' })).toBeDisabled()
    expect(within(form).getByRole('button', { name: /confirmar anonimização/i })).toBeDisabled()

    // O handler também respeita o escopo: submissão forçada não repete a anonimização.
    fireEvent.submit(form)
    expect(anonimizacaoCalls).toBe(1)

    // Prévia de inativação, inativação e reativação continuam disponíveis.
    const inativar = within(grupoAtivo).getByRole('button', { name: /inativar aluno/i })
    expect(inativar).not.toBeDisabled()
    await user.click(inativar)
    const confirmarInativacao = await within(grupoAtivo).findByRole('button', { name: /confirmar inativação/i })
    expect(confirmarInativacao).not.toBeDisabled()
    await user.click(confirmarInativacao)
    await waitFor(() => {
      expect(callsTo(`/alunos/${ALUNO_ID}/inativacao`)).toHaveLength(1)
    })

    const reativar = within(grupoInativo).getByRole('button', { name: /reativar aluno/i })
    expect(reativar).not.toBeDisabled()
    await user.click(reativar)
    await waitFor(() => {
      expect(callsTo(`/alunos/${ALUNO_INATIVO_ID}/reativacao`)).toHaveLength(1)
    })

    // Após o prazo, as operações cobertas são liberadas.
    act(() => { vi.advanceTimersByTime(6000) })
    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: /aguarde para tentar novamente/i })).toHaveLength(0)
      expect(screen.getByRole('button', { name: 'Baixar planilha do mês' })).not.toBeDisabled()
      expect(within(grupoAtivo).getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
    })
  })
})

function ControleCooldown() {
  const { bloqueado, segundos, mensagem, ativarCooldownSensivel } = useSensitiveCooldown()
  return (
    <div>
      <button type="button" onClick={() => ativarCooldownSensivel(10)}>Ativar 10</button>
      <button type="button" onClick={() => ativarCooldownSensivel(5)}>Ativar 5</button>
      <span data-testid="estado-cooldown">{bloqueado ? `bloqueado:${segundos}` : 'liberado'}</span>
      {mensagem ? <p>{mensagem}</p> : null}
    </div>
  )
}

function renderControleCooldown() {
  return render(
    <SessionContext.Provider value={sessionFor(USUARIO_A)}>
      <SensitiveCooldownProvider>
        <ControleCooldown />
      </SensitiveCooldownProvider>
    </SessionContext.Provider>,
  )
}

describe('Contagem regressiva do cooldown sensível', () => {
  it('deriva o tempo restante do prazo absoluto', () => {
    renderControleCooldown()
    fireEvent.click(screen.getByRole('button', { name: 'Ativar 10' }))
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('bloqueado:10')
    expect(screen.getByText(/tente novamente em 10 segundos/i)).toBeInTheDocument()

    act(() => { vi.advanceTimersByTime(3000) })
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('bloqueado:7')

    act(() => { vi.advanceTimersByTime(4000) })
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('bloqueado:3')

    act(() => { vi.advanceTimersByTime(3000) })
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('liberado')
    expect(screen.queryByText(/tente novamente em/i)).not.toBeInTheDocument()
  })

  it('prazo maior reinicia a contagem e prazo menor é ignorado', () => {
    renderControleCooldown()
    fireEvent.click(screen.getByRole('button', { name: 'Ativar 5' }))
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('bloqueado:5')

    fireEvent.click(screen.getByRole('button', { name: 'Ativar 10' }))
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('bloqueado:10')

    act(() => { vi.advanceTimersByTime(2000) })
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('bloqueado:8')

    fireEvent.click(screen.getByRole('button', { name: 'Ativar 5' }))
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('bloqueado:8')
    expect(screen.getByText(/tente novamente em 8 segundos/i)).toBeInTheDocument()

    act(() => { vi.advanceTimersByTime(8000) })
    expect(screen.getByTestId('estado-cooldown')).toHaveTextContent('liberado')
  })
})
