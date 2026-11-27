import type { AlunoApi } from '../types'

export const ALUNO_ANONIMIZADO_NOME = 'Aluno anonimizado'

export function isAlunoAnonimizado(aluno: Pick<AlunoApi, 'nome'>): boolean {
  return aluno.nome === ALUNO_ANONIMIZADO_NOME
}
