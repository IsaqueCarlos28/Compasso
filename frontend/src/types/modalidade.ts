/** Frequência de cobrança aceita por modalidades e contratações. */
export type FrequenciaCobranca = 'MENSAL' | 'POR_AULA'

/**
 * Modalidade do catálogo interno do professor, conforme o schema
 * `ModalidadeGestao` do contrato. Usada pela gestão de modalidades e pela
 * criação de contratações.
 */
export interface ModalidadeGestaoApi {
  id: string
  nome: string
  descricao: string | null
  valorReferencia: number | null
  frequenciaCobrancaPadrao: FrequenciaCobranca | null
  duracaoMinutos: number | null
  ativa: boolean
}
