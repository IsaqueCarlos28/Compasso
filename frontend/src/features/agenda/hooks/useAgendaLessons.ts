import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getAlunoNome,
  getAula,
  listAlunosResumo,
  listAulas,
  listModalidadesResumo,
} from '../services/agendaApi'
import { createLookupMap, mapAulaToLesson } from '../services/lessonMapper'
import type { AgendaLesson, AgendaLessonStatus, AgendaViewMode } from '../types'
import type { AulaApi, ListAulasParams, PageResponse } from '../types/api'
import { getPeriodRange } from '../utils/period'

export interface AgendaListFilters {
  alunoId?: string
  status?: AgendaLessonStatus
  page: number
  size: number
  sort: string
}

interface UseAgendaLessonsOptions {
  date: string
  view: AgendaViewMode
  filters: AgendaListFilters
  staticLessons?: AgendaLesson[]
}

interface UseAgendaLessonsResult {
  lessons: AgendaLesson[]
  page: Pick<PageResponse<AulaApi>, 'page' | 'size' | 'totalElements' | 'totalPages' | 'first' | 'last'> | null
  isLoading: boolean
  isRefreshing: boolean
  error: unknown
  lookupError: unknown
  refetch: () => void
}

interface LookupCache {
  alunos: Map<string, string>
  modalidades: Map<string, string>
}

function emptyLookups(): LookupCache {
  return { alunos: new Map(), modalidades: new Map() }
}

async function resolveLookups(
  aulas: AulaApi[],
  cache: LookupCache,
): Promise<LookupCache> {
  const missingAlunoIds = [...new Set(aulas.map((a) => a.alunoId))].filter(
    (id) => !cache.alunos.has(id),
  )
  const missingModalidadeIds = [
    ...new Set(aulas.map((a) => a.modalidadeId).filter(Boolean)),
  ].filter((id) => !cache.modalidades.has(id))

  if (missingAlunoIds.length === 0 && missingModalidadeIds.length === 0) return cache

  const [alunosRes, modalidadesRes] = await Promise.all([
    missingAlunoIds.length > 0
      ? listAlunosResumo().catch((err) => Promise.reject(err))
      : Promise.resolve(null),
    missingModalidadeIds.length > 0
      ? listModalidadesResumo().catch((err) => Promise.reject(err))
      : Promise.resolve(null),
  ])

  const nextAlunos = new Map(cache.alunos)
  const nextModalidades = new Map(cache.modalidades)

  if (alunosRes) {
    for (const [id, nome] of createLookupMap(alunosRes)) nextAlunos.set(id, nome)
  }
  if (modalidadesRes) {
    for (const [id, nome] of createLookupMap(modalidadesRes)) nextModalidades.set(id, nome)
  }

  const stillMissing = missingAlunoIds.filter((id) => !nextAlunos.has(id))
  if (stillMissing.length > 0) {
    const results = await Promise.allSettled(stillMissing.map((id) => getAlunoNome(id)))
    const rejected = results.find((r): r is PromiseRejectedResult => r.status === 'rejected')
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        nextAlunos.set(result.value.id, result.value.nome)
      }
    }
    // If the fallback lookup also failed, surface the error instead of masking.
    if (rejected && stillMissing.some((id) => !nextAlunos.has(id))) {
      throw rejected.reason
    }
  }

  return { alunos: nextAlunos, modalidades: nextModalidades }
}

export function useAgendaLessons({
  date,
  view,
  filters,
  staticLessons,
}: UseAgendaLessonsOptions): UseAgendaLessonsResult {
  const [lessons, setLessons] = useState<AgendaLesson[]>(staticLessons ?? [])
  const [page, setPage] = useState<UseAgendaLessonsResult['page']>(null)
  const [isLoading, setIsLoading] = useState(!staticLessons)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [lookupError, setLookupError] = useState<unknown>(null)
  const lookupsRef = useRef<LookupCache>(emptyLookups())
  const requestIdRef = useRef(0)
  const hasDataRef = useRef(!!staticLessons)

  const fetchLessons = useCallback(async (invalidateLookups = false) => {
    if (staticLessons) {
      setLessons(staticLessons)
      setPage(null)
      setError(null)
      setLookupError(null)
      setIsLoading(false)
      setIsRefreshing(false)
      return
    }

    const id = ++requestIdRef.current
    const isInitial = !hasDataRef.current
    setIsLoading(isInitial)
    setIsRefreshing(!isInitial)
    setError(null)
    setLookupError(null)

    if (invalidateLookups) {
      lookupsRef.current = emptyLookups()
    }

    try {
      const { inicio, fim } = getPeriodRange(date, view)
      const response = await listAulas({
        inicio,
        fim,
        alunoId: filters.alunoId || undefined,
        status: filters.status,
        page: filters.page,
        size: filters.size,
        sort: filters.sort as ListAulasParams['sort'],
      })
      if (id !== requestIdRef.current) return

      let lookups = lookupsRef.current
      try {
        lookups = await resolveLookups(response.content, lookups)
        if (id !== requestIdRef.current) return
        lookupsRef.current = lookups
      } catch (lookupErr) {
        if (id !== requestIdRef.current) return
        // Do not mask dependency failures as empty/valid data: keep previous names when available,
        // but expose the lookup error so the UI can signal the problem.
        setLookupError(lookupErr)
      }

      if (id !== requestIdRef.current) return
      setLessons(
        response.content.map((aula) => mapAulaToLesson(aula, lookups.alunos, lookups.modalidades)),
      )
      setPage({
        page: response.page,
        size: response.size,
        totalElements: response.totalElements,
        totalPages: response.totalPages,
        first: response.first,
        last: response.last,
      })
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
  }, [date, view, filters.alunoId, filters.status, filters.page, filters.size, filters.sort, staticLessons])

  useEffect(() => {
    void fetchLessons()
  }, [fetchLessons])

  const refetch = useCallback(() => {
    void fetchLessons(true)
  }, [fetchLessons])

  return { lessons, page, isLoading, isRefreshing, error, lookupError, refetch }
}

export async function fetchLessonDetails(
  aulaId: string,
  lookups?: { alunos: Map<string, string>; modalidades: Map<string, string> },
): Promise<AgendaLesson> {
  const aula = await getAula(aulaId)
  const alunos = lookups?.alunos ?? new Map<string, string>()
  const modalidades = lookups?.modalidades ?? new Map<string, string>()

  if (!alunos.has(aula.alunoId)) {
    try {
      const aluno = await getAlunoNome(aula.alunoId)
      if (aluno) alunos.set(aluno.id, aluno.nome)
    } catch (error) {
      const status = (error as { status?: number } | null)?.status
      // 404 é ausência contratual; demais falhas não devem ser mascaradas.
      if (status !== 404) throw error
    }
  }

  return mapAulaToLesson(aula, alunos, modalidades)
}
