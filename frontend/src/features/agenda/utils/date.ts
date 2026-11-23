import type { AgendaViewMode } from '../types'

export function parseISODate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1)
}

export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getTodayISODate(): string {
  return toISODate(new Date())
}

export function addDays(date: string, amount: number): string {
  const next = parseISODate(date)
  next.setDate(next.getDate() + amount)
  return toISODate(next)
}

export function startOfWeek(date: string): string {
  const current = parseISODate(date)
  const day = current.getDay()
  const diff = day === 0 ? -6 : 1 - day
  current.setDate(current.getDate() + diff)
  return toISODate(current)
}

export function getWeekDays(date: string): string[] {
  const start = startOfWeek(date)
  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export function formatDateLong(date: string): string {
  return parseISODate(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export function formatDayLabel(date: string): string {
  return parseISODate(date).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

export function formatWeekRange(date: string): string {
  const days = getWeekDays(date)
  const first = parseISODate(days[0] ?? date)
  const last = parseISODate(days[6] ?? date)
  const sameMonth = first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear()
  const firstLabel = first.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    ...(sameMonth ? {} : { year: 'numeric' }),
  })
  const lastLabel = last.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
  return `${firstLabel} a ${lastLabel}`
}

export function formatPeriodLabel(date: string, view: AgendaViewMode): string {
  return view === 'day' ? formatDateLong(date) : formatWeekRange(date)
}

export function getPeriodTitle(view: AgendaViewMode): string {
  return view === 'day' ? 'Visualização diária' : 'Visualização semanal'
}

export function movePeriod(date: string, view: AgendaViewMode, direction: -1 | 1): string {
  return addDays(date, view === 'day' ? direction : direction * 7)
}

export function isSameISODate(left: string, right: string): boolean {
  return left === right
}
