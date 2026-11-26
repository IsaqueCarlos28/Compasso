import { describe, expect, it } from 'vitest'
import {
  formatLessonTimeRange,
  getAgendaHours,
  getLessonDate,
  getLessonTime,
  getLessonsForDate,
  groupLessonsByHour,
} from '../src/features/agenda/utils/lessons'
import type { AgendaLesson } from '../src/features/agenda/types'

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function expectedLocalDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function expectedLocalTime(iso: string): string {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function makeLesson(overrides: Partial<AgendaLesson> = {}): AgendaLesson {
  return {
    id: 'aula-1',
    inicioEm: '2026-11-23T09:00:00Z',
    fimEm: '2026-11-23T10:00:00Z',
    alunoNome: 'Aluno Teste',
    modalidade: 'Violão',
    status: 'AGENDADA',
    ...overrides,
  }
}

describe('lessons timezone handling', () => {
  it('converte timestamp UTC (Z) que altera o dia local', () => {
    const localOffset = new Date('2026-11-24T00:00:00Z').getTimezoneOffset()
    const utc = localOffset > 0 ? '2026-11-24T00:30:00Z' : '2026-11-24T23:30:00Z'
    const utcDay = utc.slice(0, 10)
    const localDay = expectedLocalDate(utc)

    // Garante cenário de mudança de dia quando o ambiente possui offset; em UTC puro, valida conversão local correta.
    if (localOffset !== 0) {
      expect(localDay).not.toBe(utcDay)
    }

    expect(getLessonDate(makeLesson({ inicioEm: utc }))).toBe(localDay)
    expect(getLessonTime(utc)).toBe(expectedLocalTime(utc))
  })

  it('converte timestamp UTC (Z) que altera o horário mas mantém o dia local', () => {
    const localOffset = new Date('2026-11-23T12:00:00Z').getTimezoneOffset()
    const utc = localOffset === 0 ? '2026-11-23T12:30:00Z' : '2026-11-23T12:00:00Z'
    const utcDay = utc.slice(0, 10)
    const localDay = expectedLocalDate(utc)
    const localTime = expectedLocalTime(utc)

    expect(localDay).toBe(utcDay)
    if (localOffset === 0) {
      expect(localTime).toBe('12:30')
    } else {
      expect(localTime).not.toBe('12:00')
    }

    expect(getLessonDate(makeLesson({ inicioEm: utc }))).toBe(localDay)
    expect(getLessonTime(utc)).toBe(localTime)
  })

  it('converte timestamp com offset explícito diferente do fuso local', () => {
    const localOffsetMinutes = new Date('2026-11-23T12:00:00Z').getTimezoneOffset()
    const differentOffsetMinutes = localOffsetMinutes === 0 ? -180 : 0
    const sign = differentOffsetMinutes > 0 ? '-' : '+'
    const abs = Math.abs(differentOffsetMinutes)
    const hh = pad(Math.floor(abs / 60))
    const mm = pad(abs % 60)
    const iso = `2026-11-23T12:00:00${sign}${hh}:${mm}`

    expect(getLessonDate(makeLesson({ inicioEm: iso }))).toBe(expectedLocalDate(iso))
    expect(getLessonTime(iso)).toBe(expectedLocalTime(iso))
  })

  it('converte timestamp com offset equivalente ao fuso local', () => {
    const reference = new Date(2026, 10, 23, 9, 30, 0)
    const offsetMinutes = reference.getTimezoneOffset()
    const sign = offsetMinutes > 0 ? '-' : '+'
    const abs = Math.abs(offsetMinutes)
    const hh = pad(Math.floor(abs / 60))
    const mm = pad(abs % 60)
    const iso = `2026-11-23T09:30:00${sign}${hh}:${mm}`

    expect(getLessonDate(makeLesson({ inicioEm: iso }))).toBe('2026-11-23')
    expect(getLessonTime(iso)).toBe('09:30')
  })

  it('agrupa aula no dia local correto após conversão', () => {
    const inicioEm = '2026-11-24T01:00:00Z'
    const fimEm = '2026-11-24T02:00:00Z'
    const localDay = expectedLocalDate(inicioEm)
    const lesson = makeLesson({ inicioEm, fimEm })

    expect(getLessonsForDate([lesson], localDay)).toHaveLength(1)
    expect(getLessonsForDate([lesson], inicioEm.slice(0, 10))).toHaveLength(
      localDay === inicioEm.slice(0, 10) ? 1 : 0,
    )
  })

  it('extrai horário local e formata intervalo corretamente', () => {
    const inicioEm = '2026-11-23T12:00:00Z'
    const fimEm = '2026-11-23T13:30:00Z'
    const lesson = makeLesson({ inicioEm, fimEm })

    expect(getLessonTime(inicioEm)).toBe(expectedLocalTime(inicioEm))
    expect(getLessonTime(fimEm)).toBe(expectedLocalTime(fimEm))
    expect(formatLessonTimeRange(lesson)).toBe(
      `${expectedLocalTime(inicioEm)} - ${expectedLocalTime(fimEm)}`,
    )
  })

  it('mantém agrupamento por hora e horas da agenda com horários locais', () => {
    const lesson = makeLesson({ inicioEm: '2026-11-23T12:00:00Z', fimEm: '2026-11-23T13:00:00Z' })
    const localHour = expectedLocalTime(lesson.inicioEm).slice(0, 2)
    const groups = groupLessonsByHour([lesson])
    const hours = getAgendaHours([lesson])

    expect(groups).toEqual([[`${localHour}:00`, [lesson]]])
    expect(hours).toContain(`${localHour}:00`)
  })

  it('trata timestamp inválido de forma segura sem lançar exceção', () => {
    const invalidLesson = makeLesson({ inicioEm: 'data-invalida', fimEm: 'outra-invalida' })

    expect(() => getLessonDate(invalidLesson)).not.toThrow()
    expect(() => getLessonTime('invalido')).not.toThrow()
    expect(() => formatLessonTimeRange(invalidLesson)).not.toThrow()
    expect(() => getLessonsForDate([invalidLesson], '2026-11-23')).not.toThrow()
    expect(() => groupLessonsByHour([invalidLesson])).not.toThrow()
    expect(() => getAgendaHours([invalidLesson])).not.toThrow()

    expect(getLessonDate(invalidLesson)).toBe('')
    expect(getLessonTime('invalido')).toBe('')
    expect(formatLessonTimeRange(invalidLesson)).toBe('')
    expect(getLessonsForDate([invalidLesson], '2026-11-23')).toEqual([])
    expect(groupLessonsByHour([invalidLesson])).toEqual([])
    expect(getAgendaHours([invalidLesson])).toEqual([
      '08:00',
      '09:00',
      '10:00',
      '11:00',
      '12:00',
      '13:00',
      '14:00',
      '15:00',
      '16:00',
      '17:00',
      '18:00',
    ])
  })
})
