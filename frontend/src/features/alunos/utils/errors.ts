import type { ApiError } from '../../../types/api'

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

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const apiError = error as Partial<ApiError> | null
  const message = apiError?.problem?.detail ?? apiError?.problem?.title ?? apiError?.message
  if (typeof message === 'string' && message.trim()) return message
  return fallback
}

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
