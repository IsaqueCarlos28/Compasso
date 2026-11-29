import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlunoLifecycleSection } from '../src/features/alunos/components/AlunoLifecycleSection'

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

function makeRateLimitError(seconds: number) {
  return Object.assign(new Error('Too many requests'), {
    status: 429,
    problem: { title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' },
    headers: new Headers({ 'Retry-After': String(seconds) }),
    retryAfterSeconds: seconds,
  })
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

describe('AlunoLifecycleSection cooldown', () => {
  it('ativa cooldown após 429 e desabilita controles sensíveis', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onRefresh = vi.fn()

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${aluno.id}/inativacao/previa`) {
        return Promise.resolve({ aulasFuturas: 1, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 })
      }
      if (path === `/alunos/${aluno.id}/inativacao` && init?.method === 'POST') {
        return Promise.reject(makeRateLimitError(2))
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(<AlunoLifecycleSection aluno={aluno} onRefresh={onRefresh} />)

    // Preview inativação
    await user.click(screen.getByRole('button', { name: /inativar aluno/i }))
    expect(await screen.findByText(/prévia de inativação/i)).toBeInTheDocument()

    // Confirm inativação -> 429
    await user.click(screen.getByRole('button', { name: /confirmar inativação/i }))

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })

    // Controls should be disabled during cooldown
    expect(screen.getByRole('button', { name: /inativar aluno/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /exportar dados/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /anonimizar aluno/i })).toBeDisabled()

    // Verify no second call was made
    const inativarCalls = mockApiRequest.mock.calls.filter(
      ([p, i]) => p === `/alunos/${aluno.id}/inativacao` && (i as RequestInit | undefined)?.method === 'POST',
    )
    expect(inativarCalls).toHaveLength(1)
  })

  it('libera controles após o período de Retry-After', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onRefresh = vi.fn()

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${aluno.id}/inativacao/previa`) {
        return Promise.resolve({ aulasFuturas: 1, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 })
      }
      if (path === `/alunos/${aluno.id}/inativacao` && init?.method === 'POST') {
        return Promise.reject(makeRateLimitError(2))
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(<AlunoLifecycleSection aluno={aluno} onRefresh={onRefresh} />)

    await user.click(screen.getByRole('button', { name: /inativar aluno/i }))
    expect(await screen.findByText(/prévia de inativação/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /confirmar inativação/i }))

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })

    // Still blocked before full period
    vi.advanceTimersByTime(1000)
    expect(screen.getByRole('button', { name: /inativar aluno/i })).toBeDisabled()

    // Advance remaining time
    vi.advanceTimersByTime(1000)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
    })
  })

  it('limpa timer no unmount sem atualizações indevidas', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onRefresh = vi.fn()

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${aluno.id}/inativacao/previa`) {
        return Promise.resolve({ aulasFuturas: 1, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 })
      }
      if (path === `/alunos/${aluno.id}/inativacao` && init?.method === 'POST') {
        return Promise.reject(makeRateLimitError(5))
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    const { unmount } = render(<AlunoLifecycleSection aluno={aluno} onRefresh={onRefresh} />)

    await user.click(screen.getByRole('button', { name: /inativar aluno/i }))
    expect(await screen.findByText(/prévia de inativação/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /confirmar inativação/i }))

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })

    unmount()
    // Advance timers after unmount - should not throw
    vi.advanceTimersByTime(5000)
    // No crash = success
  })

  it('429 sem Retry-After não gera bloqueio arbitrário', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onRefresh = vi.fn()

    mockApiRequest.mockImplementation((path: string, init?: RequestInit) => {
      if (path === `/alunos/${aluno.id}/inativacao/previa`) {
        return Promise.resolve({ aulasFuturas: 1, cobrancasPendentesCancelaveis: 0, cobrancasPagasRelacionadas: 0 })
      }
      if (path === `/alunos/${aluno.id}/inativacao` && init?.method === 'POST') {
        return Promise.reject(Object.assign(new Error('Too many'), {
          status: 429,
          problem: { title: 'Too Many Requests', status: 429, code: 'SENSITIVE_REAUTH_LOCKED' },
          headers: new Headers(),
          retryAfterSeconds: null,
        }))
      }
      return Promise.reject(new Error(`unexpected ${String(init?.method ?? 'GET')} ${path}`))
    })

    render(<AlunoLifecycleSection aluno={aluno} onRefresh={onRefresh} />)

    await user.click(screen.getByRole('button', { name: /inativar aluno/i }))
    expect(await screen.findByText(/prévia de inativação/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /confirmar inativação/i }))

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas de confirmação/i)).toBeInTheDocument()
    })

    // Controls should NOT be blocked (no Retry-After)
    expect(screen.getByRole('button', { name: /inativar aluno/i })).not.toBeDisabled()
  })
})