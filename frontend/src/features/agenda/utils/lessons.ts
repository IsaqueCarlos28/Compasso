import type { AgendaLesson, AgendaLessonStatus } from '../types'

export const LESSON_STATUS_LABELS: Record<AgendaLessonStatus, string> = {
  AGENDADA: 'Agendada',
  DADA: 'Dada',
  FALTA: 'Falta',
  CANCELADA: 'Cancelada',
}

export const LESSON_STATUS_VARIANTS: Record<AgendaLessonStatus, 'info' | 'success' | 'warning' | 'error'> = {
  AGENDADA: 'info',
  DADA: 'success',
  FALTA: 'warning',
  CANCELADA: 'error',
}

export function getLessonDate(lesson: AgendaLesson): string {
  return lesson.inicioEm.slice(0, 10)
}

export function getLessonTime(value: string): string {
  const match = value.match(/T(\d{2}:\d{2})/)
  return match?.[1] ?? value
}

export function formatLessonTimeRange(lesson: AgendaLesson): string {
  return `${getLessonTime(lesson.inicioEm)} - ${getLessonTime(lesson.fimEm)}`
}

export function getLessonsForDate(lessons: AgendaLesson[], date: string): AgendaLesson[] {
  return lessons
    .filter((lesson) => getLessonDate(lesson) === date)
    .sort((a, b) => a.inicioEm.localeCompare(b.inicioEm) || a.alunoNome.localeCompare(b.alunoNome))
}

export function groupLessonsByHour(lessons: AgendaLesson[]): Array<[string, AgendaLesson[]]> {
  const groups = new Map<string, AgendaLesson[]>()
  for (const lesson of lessons) {
    const hour = getLessonTime(lesson.inicioEm).slice(0, 2)
    const key = `${hour}:00`
    const existing = groups.get(key)
    if (existing) {
      existing.push(lesson)
    } else {
      groups.set(key, [lesson])
    }
  }
  return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b))
}

export function getAgendaHours(lessons: AgendaLesson[]): string[] {
  const hours = new Set<number>()
  for (let hour = 8; hour <= 18; hour += 1) hours.add(hour)
  for (const lesson of lessons) {
    const startHour = Number(getLessonTime(lesson.inicioEm).slice(0, 2))
    const endHour = Number(getLessonTime(lesson.fimEm).slice(0, 2))
    if (!Number.isNaN(startHour)) hours.add(startHour)
    if (!Number.isNaN(endHour)) hours.add(endHour)
  }
  const min = Math.min(...hours)
  const max = Math.max(...hours)
  const result: string[] = []
  for (let hour = min; hour <= max; hour += 1) {
    result.push(`${String(hour).padStart(2, '0')}:00`)
  }
  return result
}
