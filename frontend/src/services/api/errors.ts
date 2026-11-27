import type { ApiError } from '../../types/api'

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const apiError = error as Partial<ApiError> | null
  const message = apiError?.problem?.detail ?? apiError?.problem?.title ?? apiError?.message
  if (typeof message === 'string' && message.trim()) return message
  return fallback
}
