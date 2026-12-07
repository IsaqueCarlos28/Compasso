import type { ApiError } from '../../types/api'

export const SENSITIVE_REAUTH_LOCKED_CODE = 'SENSITIVE_REAUTH_LOCKED'

/** Identifica o bloqueio compartilhado do limitador de reautenticação sensível. */
export function isSensitiveReauthLockout(error: unknown): boolean {
  const apiError = error as Partial<ApiError> | null
  return apiError?.status === 429 && apiError.problem?.code === SENSITIVE_REAUTH_LOCKED_CODE
}

/** Retry-After utilizável: finito, positivo e expresso em segundos. */
export function getValidRetryAfterSeconds(error: unknown): number | null {
  const seconds = (error as Partial<ApiError> | null)?.retryAfterSeconds
  return typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0 ? seconds : null
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  // Falha de rede chega como TypeError do navegador, com mensagem em inglês.
  if (error instanceof TypeError) return `${fallback} Verifique sua conexão e tente novamente.`
  const apiError = error as Partial<ApiError> | null
  const message = apiError?.problem?.detail ?? apiError?.problem?.title ?? apiError?.message
  if (typeof message === 'string' && message.trim()) return message
  return fallback
}

export function getRateLimitMessage(error: unknown, fallback: string): string {
  const apiError = error as Partial<ApiError> | null
  const seconds = apiError?.retryAfterSeconds
  if (typeof seconds === 'number' && Number.isFinite(seconds)) {
    if (seconds <= 0) return `${fallback} Tente novamente em instantes.`
    if (seconds < 60) return `${fallback} Tente novamente em ${seconds} segundo${seconds === 1 ? '' : 's'}.`
    const minutes = Math.ceil(seconds / 60)
    return `${fallback} Tente novamente em cerca de ${minutes} minuto${minutes === 1 ? '' : 's'}.`
  }
  return fallback
}
