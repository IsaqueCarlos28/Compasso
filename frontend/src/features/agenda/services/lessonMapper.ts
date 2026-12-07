import type { AgendaLesson } from '../types'
import type { AlunoResumoApi, AulaApi, ModalidadeResumoApi } from '../types/api'

export function createLookupMap<T extends { id: string; nome: string }>(
  items: T[],
): Map<string, string> {
  return new Map(items.map((item) => [item.id, item.nome]))
}

export function mapAulaToLesson(
  aula: AulaApi,
  alunos: Map<string, string>,
  modalidades: Map<string, string>,
): AgendaLesson {
  const modalidadeNome =
    aula.modalidadeNome ?? modalidades.get(aula.modalidadeId) ?? `Modalidade (${aula.modalidadeId.slice(0, 8)})`
  return {
    id: aula.id,
    inicioEm: aula.inicioEm,
    fimEm: aula.fimEm,
    alunoNome: alunos.get(aula.alunoId) ?? `Aluno (${aula.alunoId.slice(0, 8)})`,
    modalidade: modalidadeNome,
    status: aula.status,
    alunoId: aula.alunoId,
    planoId: aula.planoId,
    modalidadeId: aula.modalidadeId,
    observacoes: aula.observacoes ?? null,
  }
}

export function mergeLookupMaps(
  current: Map<string, string>,
  items: Array<AlunoResumoApi | ModalidadeResumoApi>,
): Map<string, string> {
  if (items.length === 0) return current
  const next = new Map(current)
  for (const item of items) next.set(item.id, item.nome)
  return next
}
