import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlunoLifecycleSection } from '../src/features/alunos/components/AlunoLifecycleSection'
import { SensitiveCooldownProvider } from '../src/app/providers/SensitiveCooldownProvider'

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

function makeRateLimitError(seconds: number, code = 'SENSITIVE_REAUTH_LOCKED') {
  return Object.assign(new Error('Too many requests'), {
    status: 429,
    problem: { title: 'Too Many Requests', status: 429, code },
    headers: new Headers({ 'Retry-After': String(seconds) }),
    retryAfterSeconds: seconds,
  })
}

function renderSection() {
  return render(
    <SensitiveCooldownProvider>
      <AlunoLifecycleSection aluno={aluno} onRefresh={vi.fn()} />
    </SensitiveCooldownProvider>,
  )
}

async function submitExport(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /exportar dados/i }))
  await user.type(screen.getByLabelText(/senha atual/i), 'SenhaCorreta1')
  await user.click(screen.getByRole('button', { name: /exportar csv/i }))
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
  it('ativa cooldown após 429 sensível na exportação e desabilita controles sensíveis', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockApiDownload.mockRejectedValueOnce(makeRateLimitError(2))

    renderSection()
    await submitExport(user)

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /inativar aluno/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /exportar dados/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /anonimizar aluno/i })).toBeDisabled()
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

    vi.advanceTimersByTime(1000)
    expect(screen.getByRole('button', { name: /inativar aluno/i })).toBeDisabled()
    vi.advanceTimersByTime(1000)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    })
  })

  it('limpa o timer do provider no unmount sem atualizações indevidas', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const realSetTimeout = globalThis.setTimeout
    const timeouts: Array<{ delay: number; id: ReturnType<typeof setTimeout> }> = []
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation((...args: Parameters<typeof setTimeout>) => {
      const id = realSetTimeout(...args)
      timeouts.push({ delay: typeof args[1] === 'number' ? args[1] : 0, id })
      return id
    })
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')

    try {
      mockApiDownload.mockRejectedValueOnce(makeRateLimitError(5))
      const { unmount } = renderSection()
      await submitExport(user)
      await waitFor(() => {
        expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
      })

      const cooldownTimer = timeouts.find((chamada) => chamada.delay === 5000)
      expect(cooldownTimer).toBeDefined()
      unmount()
      expect(clearTimeoutSpy).toHaveBeenCalledWith(cooldownTimer!.id)
      vi.advanceTimersByTime(5000)
    } finally {
      setTimeoutSpy.mockRestore()
      clearTimeoutSpy.mockRestore()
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
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: /anonimizar aluno/i })).not.toBeDisabled()
  })
})
