import type { AgendaIndicator, AgendaLesson } from '../types'

/**
 * Dados fictícios isolados para demonstração da C1.
 * Não representam integração com backend e não devem ser usados como contrato HTTP.
 */
export const AGENDA_REFERENCE_DATE = '2026-11-23'

export const agendaLessonsFixture: AgendaLesson[] = [
  {
    id: 'lesson-1',
    inicioEm: '2026-11-23T09:00:00',
    fimEm: '2026-11-23T10:00:00',
    alunoNome: 'Aluno Exemplo A',
    modalidade: 'Violão',
    status: 'AGENDADA',
  },
  {
    id: 'lesson-2',
    inicioEm: '2026-11-23T09:00:00',
    fimEm: '2026-11-23T10:00:00',
    alunoNome: 'Aluno Exemplo B',
    modalidade: 'Canto',
    status: 'DADA',
  },
  {
    id: 'lesson-3',
    inicioEm: '2026-11-23T14:00:00',
    fimEm: '2026-11-23T15:00:00',
    alunoNome: 'Aluno Exemplo C',
    modalidade: 'Piano',
    status: 'FALTA',
  },
  {
    id: 'lesson-4',
    inicioEm: '2026-11-24T10:00:00',
    fimEm: '2026-11-24T11:00:00',
    alunoNome: 'Aluno Exemplo D',
    modalidade: 'Teoria musical',
    status: 'CANCELADA',
  },
  {
    id: 'lesson-5',
    inicioEm: '2026-11-25T16:00:00',
    fimEm: '2026-11-25T17:00:00',
    alunoNome: 'Aluno Exemplo E',
    modalidade: 'Violino',
    status: 'AGENDADA',
  },
  {
    id: 'lesson-6',
    inicioEm: '2026-11-27T08:00:00',
    fimEm: '2026-11-27T09:00:00',
    alunoNome: 'Aluno Exemplo F',
    modalidade: 'Bateria',
    status: 'DADA',
  },
]

export const agendaIndicatorsFixture: AgendaIndicator[] = [
  {
    id: 'visitas',
    label: 'Visitas à página pública',
    value: 'Indisponível',
    status: 'placeholder',
    note: 'Dado demonstrativo/indisponível — integração futura com backend.',
  },
  {
    id: 'cliques',
    label: 'Cliques no CTA',
    value: 'Indisponível',
    status: 'placeholder',
    note: 'Dado demonstrativo/indisponível — integração futura com backend.',
  },
  {
    id: 'recebido',
    label: 'Total recebido no mês',
    value: 'Indisponível',
    status: 'placeholder',
    note: 'Dado demonstrativo/indisponível — integração futura com backend.',
  },
  {
    id: 'atraso',
    label: 'Cobranças em atraso',
    value: 'Indisponível',
    status: 'placeholder',
    note: 'Dado demonstrativo/indisponível — integração futura com backend.',
  },
]
