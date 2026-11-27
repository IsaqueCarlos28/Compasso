export type StatusCobranca = 'PENDENTE' | 'PAGO' | 'CANCELADO'
export type SituacaoCobranca = 'PENDENTE' | 'EM_ATRASO' | 'PAGO' | 'CANCELADO'

export interface CobrancaApi {
  id: string
  alunoId: string
  planoId: string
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

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface ListCobrancasParams {
  mes?: string
  status?: StatusCobranca
  alunoId?: string
  page?: number
  size?: number
  sort?: string
}

export interface CobrancaBaixaRequest {
  recebidoEm: string
  formaPagamento?: string | null
}

export interface CobrancaExportacaoRequest {
  mes: string
  senha: string
}
