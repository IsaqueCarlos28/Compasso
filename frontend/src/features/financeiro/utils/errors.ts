import type { ApiError } from '../../../types/api'
import { getApiErrorMessage } from '../../../services/api/errors'

export { getApiErrorMessage }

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
