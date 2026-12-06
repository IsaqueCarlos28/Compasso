import type { AgendaLessonStatus } from './agenda'

export interface AulaApi {
  id: string
  alunoId: string
  planoId?: string
  modalidadeId: string
  modalidadeNome?: string
  inicioEm: string
  fimEm: string
  status: AgendaLessonStatus
  observacoes?: string | null
}

export type { PageResponse } from '../../../types/api'

export type AulaSortField = 'inicioEm' | 'fimEm' | 'status' | 'id'
export type SortDirection = 'asc' | 'desc'

export interface ListAulasParams {
  inicio: string
  fim: string
  alunoId?: string
  status?: AgendaLessonStatus
  page?: number
  size?: number
  sort?: `${AulaSortField},${SortDirection}`
}

export interface AlunoResumoApi {
  id: string
  nome: string
  ativo?: boolean
}

export interface ModalidadeResumoApi {
  id: string
  nome: string
}

export interface RepeticaoSemanalApi {
  ate: string
}

export interface AulaCreateApi {
  alunoId: string
  planoId: string
  inicioEm: string
  fimEm: string
  observacoes?: string | null
  repetirSemanalmente?: RepeticaoSemanalApi | null
}

export interface CobrancaPrevistaApi {
  inicioEm: string
  valor: number
  vencimentoEm: string
}

export interface AulaCreationPreviewApi {
  totalAulas: number
  totalCobrancasPrevistas: number
  cobrancasPrevistas: CobrancaPrevistaApi[]
}

export interface AulaCreationResultApi {
  aulas: AulaApi[]
  totalCriadas: number
  totalCobrancasPrevistas: number
}

export interface AulaPatchApi {
  inicioEm?: string
  fimEm?: string
  observacoes?: string | null
}

export interface AulaRemarcacaoApi {
  inicioEm: string
  fimEm: string
}

export interface CobrancaCancelamentoApi {
  status: 'PENDENTE' | 'PAGO' | 'CANCELADO'
  valor: number
  vencimentoEm: string
}

export interface AulaCancelamentoPreviewApi {
  aulaId: string
  status: AgendaLessonStatus
  cobranca: CobrancaCancelamentoApi | null
}

export interface AulaStatusPatchApi {
  status: AgendaLessonStatus
}

export interface IndicadoresPublicosApi {
  totalVisitas: number
  totalCliques: number
  taxaConversao: number
}

export interface AlunoAgendaResumoApi {
  id: string
  nome: string
}
