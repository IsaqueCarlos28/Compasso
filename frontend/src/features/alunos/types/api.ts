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

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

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

export type PeriodicidadePlano = 'MENSAL' | 'POR_AULA'
export type StatusPlano = 'ATIVO' | 'ENCERRADO'

export interface PlanoApi {
  id: string
  periodicidade: PeriodicidadePlano
  valor: number
  inicioEm: string
  diaVencimento?: number | null
  prazoVencimentoDias?: number | null
  status: StatusPlano
  encerradoEm?: string | null
}

export interface PlanoCreateApi {
  periodicidade: PeriodicidadePlano
  valor: number
  inicioEm: string
  diaVencimento?: number | null
  prazoVencimentoDias?: number | null
}

export interface PlanoPatchApi {
  periodicidade?: PeriodicidadePlano
  valor?: number
  inicioEm?: string
  diaVencimento?: number | null
  prazoVencimentoDias?: number | null
}

export type StatusCobranca = 'PENDENTE' | 'PAGO' | 'CANCELADO'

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
  situacao?: 'PENDENTE' | 'EM_ATRASO' | 'PAGO' | 'CANCELADO'
  recebidoEm: string | null
  formaPagamento: string | null
}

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
