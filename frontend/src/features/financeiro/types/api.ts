import type { CobrancaApi, PageResponse, SituacaoCobranca, StatusCobranca } from '../../../types/api'

export type { CobrancaApi, PageResponse, SituacaoCobranca, StatusCobranca }

export interface ListCobrancasParams {
  mes?: string
  status?: StatusCobranca
  alunoId?: string
  alunoNome?: string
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

export interface CobrancaResumoSituacaoValor {
  quantidade: number
  valorTotal: number
}

export interface CobrancaResumoDistribuicaoVencimento {
  pago: CobrancaResumoSituacaoValor
  pendente: CobrancaResumoSituacaoValor
  emAtraso: CobrancaResumoSituacaoValor
}

export interface CobrancaResumoMensal {
  mes: string
  totalRecebido: number
  distribuicaoVencimento: CobrancaResumoDistribuicaoVencimento
  quantidadeCobrancasEmAtraso: number
}
