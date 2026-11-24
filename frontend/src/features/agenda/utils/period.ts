import type { AgendaViewMode } from '../types'
import { addDays, getWeekDays } from './date'

export function getPeriodRange(date: string, view: AgendaViewMode): { inicio: string; fim: string } {
  if (view === 'day') {
    return { inicio: `${date}T00:00:00`, fim: `${date}T23:59:59` }
  }
  const days = getWeekDays(date)
  const start = days[0] ?? date
  const end = days[6] ?? addDays(date, 6)
  return { inicio: `${start}T00:00:00`, fim: `${end}T23:59:59` }
}
