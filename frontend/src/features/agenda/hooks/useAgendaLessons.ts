import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getAlunoNome,
  getAula,
  listAlunosResumo,
  listAulas,
  listModalidadesResumo,
} from '../services/agendaApi'
import { createLookupMap, mapAulaToLesson } from '../services/lessonMapper'
import type { AgendaLesson, AgendaViewMode } from '../types'
import type { AulaApi } from '../types/api'
import { getPeriodRange } from '../utils/period'

interface UseAgendaLessonsOptions {
  date: string
  view: AgendaViewMode
  staticLessons?: AgendaLesson[]
}

interface UseAgendaLessonsResult {
  lessons: AgendaLesson[]
  isLoading: boolean
  isRefreshing: boolean
  error: unknown
  refetch: () => void
}

const MAX_AULA_PAGES = 20

async function fetchAllAulas(inicio: string, fim: string): Promise<AulaApi[]> {
  const all: AulaApi[] = []
  let page = 0
  let last = false

  while (!last) {
    const response = await listAulas({ inicio, fim, page, size: 100 })
    all.push(...response.content)
    last = response.last

    if (!last && page + 1 >= MAX_AULA_PAGES) {
      throw new Error(
        'Não foi possível carregar todos os resultados da agenda. O limite de segurança de paginação foi atingido.',
      )
    }

    page += 1
  }

  return all
}

export function useAgendaLessons({
  date,
  view,
  staticLessons,
}: UseAgendaLessonsOptions): UseAgendaLessonsResult {
  const isStatic = staticLessons !== undefined
  const [lessons, setLessons] = useState<AgendaLesson[]>(staticLessons ?? [])
  const [isLoading, setIsLoading] = useState(!isStatic)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const hasDataRef = useRef(isStatic)
  const lookupsRef = useRef<{
    alunos: Map<string, string>
    modalidades: Map<string, string>
  } | null>(null)

  useEffect(() => {
    if (isStatic) {
      setLessons(staticLessons ?? [])
      setIsLoading(false)
      setIsRefreshing(false)
      setError(null)
      hasDataRef.current = true
      return
    }

    let active = true
    const range = getPeriodRange(date, view)
    setError(null)
    if (hasDataRef.current) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }

    async function load() {
      try {
        const lookupsPromise = lookupsRef.current
          ? Promise.resolve(lookupsRef.current)
          : Promise.all([
              listAlunosResumo().catch(() => []),
              listModalidadesResumo().catch(() => []),
            ]).then(([alunos, modalidades]) => {
              const value = {
                alunos: createLookupMap(alunos),
                modalidades: createLookupMap(modalidades),
              }
              lookupsRef.current = value
              return value
            })

        const [aulas, lookups] = await Promise.all([
          fetchAllAulas(range.inicio, range.fim),
          lookupsPromise,
        ])
        if (!active) return
        setLessons(aulas.map((aula) => mapAulaToLesson(aula, lookups.alunos, lookups.modalidades)))
        hasDataRef.current = true
      } catch (err) {
        if (!active) return
        setError(err)
      } finally {
        if (active) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [date, isStatic, reloadKey, staticLessons, view])

  const refetch = useCallback(() => setReloadKey((value) => value + 1), [])

  return { lessons, isLoading, isRefreshing, error, refetch }
}

export async function fetchLessonDetails(aulaId: string): Promise<AgendaLesson> {
  const aula = await getAula(aulaId)
  const [aluno, modalidades] = await Promise.all([
    getAlunoNome(aula.alunoId),
    listModalidadesResumo().catch(() => []),
  ])
  const alunosMap = new Map<string, string>()
  if (aluno) alunosMap.set(aluno.id, aluno.nome)
  const modalidadesMap = createLookupMap(modalidades)
  return mapAulaToLesson(aula, alunosMap, modalidadesMap)
}
