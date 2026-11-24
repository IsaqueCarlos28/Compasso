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

function parseLocalDate(value: string): Date | null {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function getLessonDate(lesson: AgendaLesson): string {
  const date = parseLocalDate(lesson.inicioEm)
  if (!date) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function getLessonTime(value: string): string {
  const date = parseLocalDate(value)
  if (!date) return ''
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatLessonTimeRange(lesson: AgendaLesson): string {
  const start = getLessonTime(lesson.inicioEm)
  const end = getLessonTime(lesson.fimEm)
  if (!start || !end) return ''
  return `${start} - ${end}`
}

export function getLessonsForDate(lessons: AgendaLesson[], date: string): AgendaLesson[] {
  return lessons
    .filter((lesson) => getLessonDate(lesson) === date)
    .sort((a, b) => a.inicioEm.localeCompare(b.inicioEm) || a.alunoNome.localeCompare(b.alunoNome))
}

export function groupLessonsByHour(lessons: AgendaLesson[]): Array<[string, AgendaLesson[]]> {
  const groups = new Map<string, AgendaLesson[]>()
  for (const lesson of lessons) {
    const time = getLessonTime(lesson.inicioEm)
    const hour = time.slice(0, 2)
    if (!hour) continue
    const key = `${hour}:00`
    const existing = groups.get(key)
    if (existing) {
      existing.push(lesson)
    } else {
      groups.set(key, [lesson])
    }
  }
  return Array.from(groups.entries()).sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
}

export function getAgendaHours(lessons: AgendaLesson[]): string[] {
  const hours = new Set<number>()
  for (let hour = 8; hour <= 18; hour += 1) hours.add(hour)
  for (const lesson of lessons) {
    const start = getLessonTime(lesson.inicioEm)
    const end = getLessonTime(lesson.fimEm)
    const startHour = Number(start.slice(0, 2))
    const endHour = Number(end.slice(0, 2))
    if (start && !Number.isNaN(startHour)) hours.add(startHour)
    if (end && !Number.isNaN(endHour)) hours.add(endHour)
  }
  const min = Math.min(...hours)
  const max = Math.max(...hours)
  const result: string[] = []
  for (let hour = min; hour <= max; hour += 1) {
    result.push(`${String(hour).padStart(2, '0')}:00`)
  }
  return result
}
