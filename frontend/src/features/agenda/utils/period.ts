import type { AgendaViewMode } from '../types'
import { addDays, getWeekDays } from './date'

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function formatOffset(offsetMinutes: number): string {
  const sign = offsetMinutes > 0 ? '-' : '+'
  const abs = Math.abs(offsetMinutes)
  const hours = Math.floor(abs / 60)
  const minutes = abs % 60
  return `${sign}${pad(hours)}:${pad(minutes)}`
}

function toLocalRFC3339(date: string, hour: number, minute: number, second: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const local = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, hour, minute, second)
  const offset = formatOffset(local.getTimezoneOffset())
  return `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}T${pad(local.getHours())}:${pad(local.getMinutes())}:${pad(local.getSeconds())}${offset}`
}

export function getPeriodRange(
  date: string,
  view: AgendaViewMode,
): { inicio: string; fim: string } {
  if (view === 'day') {
    return { inicio: toLocalRFC3339(date, 0, 0, 0), fim: toLocalRFC3339(date, 23, 59, 59) }
  }
  const days = getWeekDays(date)
  const start = days[0] ?? date
  const end = days[6] ?? addDays(date, 6)
  return { inicio: toLocalRFC3339(start, 0, 0, 0), fim: toLocalRFC3339(end, 23, 59, 59) }
}

export function toLocalDateTimeRFC3339(date: string, time: string): string {
  const [hour = '0', minute = '0'] = time.split(':')
  return toLocalRFC3339(date, Number(hour), Number(minute), 0)
}

export function addMinutesToTime(time: string, minutesToAdd: number): string {
  const [hour = 0, minute = 0] = time.split(':').map(Number)
  const total = hour * 60 + minute + minutesToAdd
  const normalized = ((total % (24 * 60)) + 24 * 60) % (24 * 60)
  const nextHour = Math.floor(normalized / 60)
  const nextMinute = normalized % 60
  return `${pad(nextHour)}:${pad(nextMinute)}`
}
