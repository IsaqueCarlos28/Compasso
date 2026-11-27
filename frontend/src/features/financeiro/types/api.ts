import type { CobrancaApi, PageResponse, SituacaoCobranca, StatusCobranca } from '../../../types/api'

export type { CobrancaApi, PageResponse, SituacaoCobranca, StatusCobranca }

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
