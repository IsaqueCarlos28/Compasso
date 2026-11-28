import type { ApiError } from '../../types/api'

export function getApiErrorMessage(error: unknown, fallback: string): string {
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
