import type { FrequenciaCobranca } from '../../../types/modalidade'

export interface ResponsavelLegalApi {
  nome: string
  contato: string
}

export interface ResponsavelLegalPatchApi {
  nome?: string | null
  contato?: string | null
}

export interface AlunoApi {
  id: string
  nome: string
  telefone?: string | null
  email?: string | null
  dataNascimento?: string | null
  observacoes?: string | null
  responsavelLegal?: ResponsavelLegalApi | null
  ativo: boolean
}

export interface PlanoResumoApi {
  planoId: string
  modalidadeId: string
  modalidadeNome: string
  frequenciaCobranca: 'MENSAL' | 'POR_AULA' | string
  valor: number
  status: 'ATIVO' | 'ENCERRADO' | string
  encerradoEm: string | null
}

export interface PendenciasResumoApi {
  qtdEmAtraso: number
  qtdPendentes: number
}

export interface AlunoListItemApi extends AlunoApi {
  planosResumo: PlanoResumoApi[]
  pendenciasResumo: PendenciasResumoApi
}

export interface AlunoCreateApi {
  nome: string
  telefone: string
  dataNascimento: string
  email?: string | null
  observacoes?: string | null
  responsavelLegal?: ResponsavelLegalApi | null
}

export interface AlunoPatchApi {
  nome?: string
  telefone?: string
  dataNascimento?: string
  email?: string | null
  observacoes?: string | null
  responsavelLegal?: ResponsavelLegalPatchApi | null
}

export type { PageResponse } from '../../../types/api'

export interface ListAlunosParams {
  page?: number
  size?: number
  nome?: string
  ativo?: boolean
}

export type StatusAula = 'AGENDADA' | 'DADA' | 'FALTA' | 'CANCELADA'

export interface AulaHistoricoApi {
  id: string
  alunoId: string
  modalidadeId: string
  inicioEm: string
  fimEm: string
  status: StatusAula
  observacoes?: string | null
}

export type StatusPlano = 'ATIVO' | 'ENCERRADO'

export interface PlanoApi {
  id: string
  alunoId: string
  modalidadeId: string
  frequenciaCobranca: FrequenciaCobranca
  valor: number
  duracaoMinutos: number
  inicioEm: string
  diaVencimento: number | null
  prazoVencimentoDias: number | null
  status: StatusPlano
  encerradoEm: string | null
}

/** Ciclo mensal previsto, ainda não gerado como cobrança (GET /planos/{planoId}/cobrancas-previstas). */
export interface CobrancaPrevistaApi {
  periodoInicio: string
  periodoFim: string
  vencimentoEm: string
  valor: number
}

export interface PlanoCreateApi {
  modalidadeId: string
  frequenciaCobranca: FrequenciaCobranca
  valor: number
  duracaoMinutos: number
  inicioEm: string
  diaVencimento?: number | null
  prazoVencimentoDias?: number | null
}

export interface PlanoPatchApi {
  frequenciaCobranca?: FrequenciaCobranca
  valor?: number
  duracaoMinutos?: number
  inicioEm?: string
  diaVencimento?: number | null
  prazoVencimentoDias?: number | null
}

export type { CobrancaApi, SituacaoCobranca, StatusCobranca } from '../../../types/api'

export interface InativacaoPreviaApi {
  aulasFuturas: number
  cobrancasPendentesCancelaveis: number
  cobrancasPagasRelacionadas: number
}

export interface InativacaoResultadoApi {
  alunoId: string
  aulasCanceladas: number
  cobrancasCanceladas: number
}

export interface AnonimizacaoPreviaApi {
  dadosPessoais: string[]
  registrosPreservados: string[]
  totalAulas: number
  totalCobrancas: number
}
