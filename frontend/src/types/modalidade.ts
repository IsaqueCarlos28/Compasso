/** Frequência de cobrança aceita por modalidades e contratações. */
export type FrequenciaCobranca = 'MENSAL' | 'POR_AULA'

/**
 * Converte o valor recebido da API para o enum do contrato. Tolera minúsculas
 * (`mensal`, `por_aula`) e devolve `null` para qualquer valor desconhecido, de
 * modo que o formulário nunca guarde em estado uma frequência fora do contrato.
 */
export function normalizarFrequencia(valor: string | null | undefined): FrequenciaCobranca | null {
  const normalizado = valor?.trim().toUpperCase()
  return normalizado === 'MENSAL' || normalizado === 'POR_AULA' ? normalizado : null
}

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
