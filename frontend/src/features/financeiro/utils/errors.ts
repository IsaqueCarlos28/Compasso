import type { ApiError } from '../../../types/api'

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const apiError = error as Partial<ApiError> | null
  const message = apiError?.problem?.detail ?? apiError?.problem?.title ?? apiError?.message
  if (typeof message === 'string' && message.trim()) return message
  return fallback
}

export function getApiFieldErrors(error: unknown): Record<string, string> {
  const apiError = error as Partial<ApiError> | null
  const issues = apiError?.problem?.errors
  if (!Array.isArray(issues)) return {}
  const result: Record<string, string> = {}
  for (const issue of issues) {
    if (typeof issue.field === 'string' && typeof issue.message === 'string' && !result[issue.field]) {
      result[issue.field] = issue.message
    }
  }
  return result
}
