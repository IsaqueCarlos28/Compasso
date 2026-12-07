export type AgendaViewMode = 'day' | 'week'

export type AgendaLessonStatus = 'AGENDADA' | 'DADA' | 'FALTA' | 'CANCELADA'

export interface AgendaLesson {
  id: string
  inicioEm: string
  fimEm: string
  alunoNome: string
  modalidade: string
  status: AgendaLessonStatus
  alunoId?: string
  planoId?: string
  modalidadeId?: string
  observacoes?: string | null
}
