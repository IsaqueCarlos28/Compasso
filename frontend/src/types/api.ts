/** RFC 9457 Problem Details with the API's documented extensions. */
export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  code?: string
  requestId?: string
  errors?: ValidationIssue[]
}

export interface ValidationIssue {
  field: string
  code: string
  message: string
}

export interface ApiError extends Error {
  status: number
  problem: ProblemDetails | null
  headers: Headers | null
  retryAfterSeconds: number | null
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export type StatusCobranca = 'PENDENTE' | 'PAGO' | 'CANCELADO'
export type SituacaoCobranca = 'PENDENTE' | 'EM_ATRASO' | 'PAGO' | 'CANCELADO'

export interface CobrancaApi {
  id: string
  alunoId: string
  alunoNome: string
  planoId: string
  modalidadeNome: string
  aulaId: string | null
  valor: number
  periodoInicio: string | null
  periodoFim: string | null
  vencimentoEm: string
  status: StatusCobranca
  situacao?: SituacaoCobranca
  recebidoEm: string | null
  formaPagamento: string | null
}
