import type { ApiError } from '../../../types/api'
import { getApiErrorMessage } from '../../../services/api/errors'

export interface AlunoFieldErrors {
  nome?: string
  telefone?: string
  dataNascimento?: string
  email?: string
  observacoes?: string
  responsavelNome?: string
  responsavelContato?: string
}

const fieldMap: Record<string, keyof AlunoFieldErrors> = {
  nome: 'nome',
  telefone: 'telefone',
  dataNascimento: 'dataNascimento',
  email: 'email',
  observacoes: 'observacoes',
  'responsavelLegal.nome': 'responsavelNome',
  'responsavelLegal.contato': 'responsavelContato',
  responsavelNome: 'responsavelNome',
  responsavelContato: 'responsavelContato',
}

export { getApiErrorMessage }

export function getAlunoFieldErrors(error: unknown): AlunoFieldErrors {
  const apiError = error as Partial<ApiError> | null
  const issues = apiError?.problem?.errors
  if (!Array.isArray(issues)) return {}

  const result: AlunoFieldErrors = {}
  for (const issue of issues) {
    const key = fieldMap[issue.field]
    if (key && !result[key]) {
      result[key] = issue.message
    }
  }
  return result
}
