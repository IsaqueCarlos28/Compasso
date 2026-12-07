import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlunoLifecycleSection } from '../src/features/alunos/components/AlunoLifecycleSection'
import { SensitiveCooldownProvider } from '../src/app/providers/SensitiveCooldownProvider'
import { useSensitiveCooldown } from '../src/app/providers/sensitiveCooldownContext'

const mockApiRequest = vi.fn()
const mockApiDownload = vi.fn()

vi.mock('../src/services/api', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
  apiDownload: (...args: unknown[]) => mockApiDownload(...args),
}))

const aluno = {
  id: '11111111-1111-1111-1111-111111111111',
  nome: 'Ana Souza',
  telefone: '11999990000',
  email: 'ana@example.invalid',
  dataNascimento: '2000-05-10',
  observacoes: 'Observação',
  responsavelLegal: null,
  ativo: true,
}

const alunoInativo = { ...aluno, id: '22222222-2222-2222-2222-222222222222', nome: 'Bia Souza', ativo: false }

const previaInativacao = { aulasFuturas: 1, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 }
const previaAnonimizacao = { dadosPessoais: ['nome'], registrosPreservados: ['pagamentos'], totalAulas: 1, totalCobrancas: 1 }

function makeRateLimitError(seconds: number, code = 'SENSITIVE_REAUTH_LOCKED') {
  return Object.assign(new Error('Too many requests'), {
    status: 429,
    problem: { title: 'Too Many Requests', status: 429, code },
    headers: new Headers({ 'Retry-After': String(seconds) }),
    retryAfterSeconds: seconds,
  })
}

function ObservadorCooldown() {
  const { bloqueado, segundos } = useSensitiveCooldown()
  return <div data-testid="cooldown-global">{bloqueado ? `bloqueado:${segundos}` : 'liberado'}</div>
}

function Harness({ alunoAtual = aluno, mostrar = true }: { alunoAtual?: typeof aluno; mostrar?: boolean }) {
  return (
    <SensitiveCooldownProvider>
      <ObservadorCooldown />
      {mostrar ? <AlunoLifecycleSection aluno={alunoAtual} onRefresh={vi.fn()} /> : null}
    </SensitiveCooldownProvider>
  )
}

function renderSection(alunoAtual: typeof aluno = aluno) {
  return render(<Harness alunoAtual={alunoAtual} />)
}

async function submitExport(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /exportar dados/i }))
  await user.type(screen.getByLabelText(/senha atual/i), 'SenhaCorreta1')
  await user.click(screen.getByRole('button', { name: /baixar planilha \(csv\)/i }))
}

async function abrirAnonimizacao(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /anonimizar aluno/i }))
  return screen.findByRole('form', { name: /confirmação de anonimização/i })
}

function anonimizacaoPosts() {
  return mockApiRequest.mock.calls.filter(([path, init]) =>
    String(path).includes('/anonimizacao') &&
    !String(path).includes('/previa') &&
    (init as RequestInit | undefined)?.method === 'POST')
}

function inativacaoPosts() {
  return mockApiRequest.mock.calls.filter(([path, init]) =>
    String(path).includes('/inativacao') &&
    !String(path).includes('/previa') &&
    (init as RequestInit | undefined)?.method === 'POST')
}

beforeEach(() => {
  mockApiRequest.mockReset()
  mockApiDownload.mockReset()
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('AlunoLifecycleSection cooldown compartilhado', () => {
  it('ativa cooldown após 429 sensível na exportação e bloqueia apenas operações cobertas', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockApiDownload.mockRejectedValueOnce(makeRateLimitError(2))

    renderSection()
    await submitExport(user)

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /exportar dados/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /baixar planilha \(csv\)/i })).toBeDisabled()
    // Inativação, reativação e prévia de anonimização não usam o limitador.
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: /anonimizar aluno/i })).not.toBeDisabled()
    expect(mockApiDownload).toHaveBeenCalledTimes(1)
  })

  it('libera controles após o período de Retry-After', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockApiDownload.mockRejectedValueOnce(makeRateLimitError(2))

    renderSection()
    await submitExport(user)
    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })

    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('button', { name: /exportar dados/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    act(() => vi.advanceTimersByTime(1000))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
      expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    })
  })

  it('limpa o timer do provider no unmount sem atualizações indevidas', async () => {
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
      mockApiDownload.mockRejectedValueOnce(makeRateLimitError(5))
      const { unmount } = renderSection()
      await submitExport(user)
      await waitFor(() => {
        expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
      })

      const cooldownTimer = intervals.find((chamada) => chamada.delay === 1000)
      expect(cooldownTimer).toBeDefined()
      unmount()
      expect(clearIntervalSpy).toHaveBeenCalledWith(cooldownTimer!.id)
      act(() => vi.advanceTimersByTime(5000))
    } finally {
      setIntervalSpy.mockRestore()
      clearIntervalSpy.mockRestore()
    }
  })

  it('429 sem Retry-After não gera bloqueio arbitrário', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockApiDownload.mockRejectedValueOnce(Object.assign(new Error('Too many'), {
      status: 429,
      problem: { title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' },
      headers: new Headers(),
      retryAfterSeconds: null,
    }))

    renderSection()
    await submitExport(user)

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
  })

  it('429 com código diferente não ativa o cooldown sensível', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockApiDownload.mockRejectedValueOnce(makeRateLimitError(10, 'ALUNO_LIMIT_EXCEEDED'))

    renderSection()
    await submitExport(user)

    await waitFor(() => {
      expect(screen.getByText(/tente novamente em 10 segundos/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /exportar dados/i })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: /anonimizar aluno/i })).not.toBeDisabled()
  })

  it('durante o cooldown, bloqueia exportação/anonimização e mantém prévia, inativação e cancelamentos', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockApiDownload.mockRejectedValueOnce(makeRateLimitError(5))
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path.includes('/inativacao/previa')) return Promise.resolve(previaInativacao)
      if (path.includes('/inativacao') && init?.method === 'POST') return Promise.resolve({ alunoId: aluno.id, aulasCanceladas: 1, cobrancasCanceladas: 0 })
      if (path.includes('/anonimizacao/previa')) return Promise.resolve(previaAnonimizacao)
      if (path.includes('/anonimizacao') && init?.method === 'POST') return Promise.resolve(undefined)
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    renderSection()
    await submitExport(user)
    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })

    // Exportação coberta: formulário aberto com submit desabilitado; handler também bloqueia.
    const exportForm = screen.getByRole('button', { name: /baixar planilha \(csv\)/i }).closest('form')!
    expect(screen.getByRole('button', { name: /baixar planilha \(csv\)/i })).toBeDisabled()
    fireEvent.submit(exportForm)
    expect(mockApiDownload).toHaveBeenCalledTimes(1)

    // Cancelar o formulário de exportação continua disponível.
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('button', { name: /baixar planilha \(csv\)/i })).not.toBeInTheDocument()

    // Prévia de anonimização disponível; submissão coberta permanece bloqueada.
    const anonForm = await abrirAnonimizacao(user)
    await user.type(screen.getByLabelText(/senha atual/i), 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    expect(screen.getByRole('button', { name: /confirmar anonimização/i })).toBeDisabled()
    fireEvent.submit(anonForm)
    expect(anonimizacaoPosts()).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('form', { name: /confirmação de anonimização/i })).not.toBeInTheDocument()

    // Prévia e confirmação de inativação seguem disponíveis.
    await user.click(screen.getByRole('button', { name: /inativar aluno/i }))
    const confirmarInativacao = await screen.findByRole('button', { name: /confirmar inativação/i })
    expect(confirmarInativacao).not.toBeDisabled()
    await user.click(confirmarInativacao)
    await waitFor(() => {
      expect(inativacaoPosts()).toHaveLength(1)
    })

    expect(mockApiDownload).toHaveBeenCalledTimes(1)
    expect(anonimizacaoPosts()).toHaveLength(0)
  })

  it('reativação continua disponível durante o cooldown', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockApiDownload.mockRejectedValueOnce(makeRateLimitError(5))
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path.includes('/reativacao') && init?.method === 'POST') return Promise.resolve(undefined)
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    renderSection(alunoInativo)
    await submitExport(user)
    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })

    const reativar = screen.getByRole('button', { name: /reativar aluno/i })
    expect(reativar).not.toBeDisabled()
    await user.click(reativar)
    await waitFor(() => {
      const posts = mockApiRequest.mock.calls.filter(([path, init]) =>
        String(path).includes('/reativacao') && (init as RequestInit | undefined)?.method === 'POST')
      expect(posts).toHaveLength(1)
    })
  })

  it('429 sensível de exportação obsoleta ativa o cooldown global mesmo após desmontar o aluno', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let rejectExport!: (error: unknown) => void
    mockApiDownload.mockImplementationOnce(() => new Promise((_, reject) => { rejectExport = reject }))

    const { rerender } = render(<Harness />)
    await submitExport(user)

    // Navegação desmonta o consumidor com a requisição ainda em voo.
    rerender(<Harness mostrar={false} />)

    rejectExport(makeRateLimitError(5))
    await waitFor(() => {
      expect(screen.getByTestId('cooldown-global')).toHaveTextContent('bloqueado:5')
    })
    expect(screen.queryByText(/não foi possível exportar os dados do aluno/i)).not.toBeInTheDocument()

    // O cooldown global permanece ao remontar o módulo, e os controles não cobertos seguem ativos.
    rerender(<Harness />)
    expect(screen.getByRole('button', { name: /exportar dados/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: /anonimizar aluno/i })).not.toBeDisabled()
  })

  it('429 sensível de anonimização obsoleta ativa o cooldown global mesmo após desmontar o aluno', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let rejectAnonimizacao!: (error: unknown) => void
    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path.includes('/anonimizacao/previa')) return Promise.resolve(previaAnonimizacao)
      if (path.includes('/anonimizacao') && init?.method === 'POST') {
        return new Promise((_, reject) => { rejectAnonimizacao = reject })
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    const { rerender } = render(<Harness />)
    const form = await abrirAnonimizacao(user)
    await user.type(screen.getByLabelText(/senha atual/i), 'SenhaCorreta1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /confirmar anonimização/i }))
    expect(form).toBeInTheDocument()

    rerender(<Harness mostrar={false} />)

    rejectAnonimizacao(makeRateLimitError(4))
    await waitFor(() => {
      expect(screen.getByTestId('cooldown-global')).toHaveTextContent('bloqueado:4')
    })
    expect(screen.queryByText(/não foi possível anonimizar o aluno/i)).not.toBeInTheDocument()
  })
})
