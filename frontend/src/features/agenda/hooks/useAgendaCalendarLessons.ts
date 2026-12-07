import { useCallback, useEffect, useRef, useState } from 'react'
import { getAlunoNome, listAlunosResumo, listAulas, listModalidadesResumo } from '../services/agendaApi'
import { createLookupMap, mapAulaToLesson } from '../services/lessonMapper'
import type { AgendaLesson, AgendaLessonStatus, AgendaViewMode } from '../types'
import type { AulaApi, ListAulasParams } from '../types/api'
import { getPeriodRange } from '../utils/period'

export const CALENDAR_MAX_PAGES = 10

interface UseAgendaCalendarLessonsOptions {
  date: string
  view: AgendaViewMode
  alunoId?: string
  status?: AgendaLessonStatus
  sort: string
  staticLessons?: AgendaLesson[]
}

interface LookupCache {
  alunos: Map<string, string>
  modalidades: Map<string, string>
}

function emptyLookups(): LookupCache {
  return { alunos: new Map(), modalidades: new Map() }
}

async function resolveLookups(aulas: AulaApi[], cache: LookupCache): Promise<LookupCache> {
  const missingAlunoIds = [...new Set(aulas.map((a) => a.alunoId))].filter((id) => !cache.alunos.has(id))
  const missingModalidadeIds = [...new Set(aulas.map((a) => a.modalidadeId).filter(Boolean))].filter((id) => !cache.modalidades.has(id))
  if (missingAlunoIds.length === 0 && missingModalidadeIds.length === 0) return cache

  const [alunosRes, modalidadesRes] = await Promise.all([
    missingAlunoIds.length > 0 ? listAlunosResumo() : Promise.resolve(null),
    missingModalidadeIds.length > 0 ? listModalidadesResumo() : Promise.resolve(null),
  ])
  const nextAlunos = new Map(cache.alunos)
  const nextModalidades = new Map(cache.modalidades)
  if (alunosRes) for (const [id, nome] of createLookupMap(alunosRes)) nextAlunos.set(id, nome)
  if (modalidadesRes) for (const [id, nome] of createLookupMap(modalidadesRes)) nextModalidades.set(id, nome)

  const stillMissing = missingAlunoIds.filter((id) => !nextAlunos.has(id))
  if (stillMissing.length > 0) {
    const results = await Promise.allSettled(stillMissing.map((id) => getAlunoNome(id)))
    const rejected = results.find((r): r is PromiseRejectedResult => r.status === 'rejected')
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) nextAlunos.set(result.value.id, result.value.nome)
    }
    if (rejected && stillMissing.some((id) => !nextAlunos.has(id))) throw rejected.reason
  }
  return { alunos: nextAlunos, modalidades: nextModalidades }
}

export function useAgendaCalendarLessons({
  date,
  view,
  alunoId,
  status,
  sort,
  staticLessons,
}: UseAgendaCalendarLessonsOptions) {
  const [lessons, setLessons] = useState<AgendaLesson[]>(staticLessons ?? [])
  const [isLoading, setIsLoading] = useState(!staticLessons)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [lookupError, setLookupError] = useState<unknown>(null)
  const [truncated, setTruncated] = useState(false)
  const lookupsRef = useRef<LookupCache>(emptyLookups())
  const requestIdRef = useRef(0)
  const hasDataRef = useRef(!!staticLessons)

  const fetchAll = useCallback(async (invalidateLookups = false) => {
    if (staticLessons) {
      setLessons(staticLessons)
      setError(null)
      setLookupError(null)
      setIsLoading(false)
      setIsRefreshing(false)
      setTruncated(false)
      return
    }
    const id = ++requestIdRef.current
    const isInitial = !hasDataRef.current
    setIsLoading(isInitial)
    setIsRefreshing(!isInitial)
    setError(null)
    setLookupError(null)
    setTruncated(false)
    if (invalidateLookups) lookupsRef.current = emptyLookups()

    try {
      const { inicio, fim } = getPeriodRange(date, view)
      const all: AulaApi[] = []
      let page = 0
      let last = false
      let pagesLoaded = 0
      while (!last && pagesLoaded < CALENDAR_MAX_PAGES) {
        const response = await listAulas({
          inicio,
          fim,
          alunoId: alunoId || undefined,
          status,
          page,
          size: 100,
          sort: sort as ListAulasParams['sort'],
        })
        if (id !== requestIdRef.current) return
        all.push(...response.content)
        last = response.last
        page = response.page + 1
        pagesLoaded += 1
      }
      if (!last) setTruncated(true)

      let lookups = lookupsRef.current
      try {
        lookups = await resolveLookups(all, lookups)
        if (id !== requestIdRef.current) return
        lookupsRef.current = lookups
      } catch (lookupErr) {
        if (id !== requestIdRef.current) return
        setLookupError(lookupErr)
      }
      if (id !== requestIdRef.current) return
      setLessons(all.map((aula) => mapAulaToLesson(aula, lookups.alunos, lookups.modalidades)))
      hasDataRef.current = true
    } catch (err) {
      if (id !== requestIdRef.current) return
      setError(err)
    } finally {
      if (id === requestIdRef.current) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [date, view, alunoId, status, sort, staticLessons])

  useEffect(() => { void fetchAll() }, [fetchAll])
  const refetch = useCallback(() => { void fetchAll(true) }, [fetchAll])
  return { lessons, isLoading, isRefreshing, error, lookupError, truncated, refetch }
}
