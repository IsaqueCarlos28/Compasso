import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Notice } from '../../../components/ui'
import type { ApiError } from '../../../types/api'
import { fetchLessonDetails } from '../hooks/useAgendaLessons'
import type { AgendaLesson } from '../types'
import {
  formatLessonTimeRange,
  LESSON_STATUS_LABELS,
  LESSON_STATUS_VARIANTS,
} from '../utils/lessons'

interface LessonDetailsPanelProps {
  lessonId: string
  onClose: () => void
  staticLesson?: AgendaLesson
}

function getErrorMessage(error: unknown): { title: string; message: string } {
  const apiError = error as Partial<ApiError> | null
  const status = apiError?.status
  if (status === 404) {
    return {
      title: 'Aula não encontrada',
      message: 'A aula selecionada não foi encontrada ou não está mais disponível.',
    }
  }
  if (status === 401 || status === 403) {
    return {
      title: 'Acesso não autorizado',
      message: 'Você não tem permissão para acessar os detalhes desta aula ou sua sessão expirou.',
    }
  }
  return {
    title: 'Erro ao carregar detalhes',
    message: 'Não foi possível carregar os detalhes da aula. Tente novamente.',
  }
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function LessonDetailsPanel({ lessonId, onClose, staticLesson }: LessonDetailsPanelProps) {
  const [lesson, setLesson] = useState<AgendaLesson | null>(staticLesson ?? null)
  const [isLoading, setIsLoading] = useState(!staticLesson)
  const [error, setError] = useState<unknown>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [lessonId])

  useEffect(() => {
    if (staticLesson) {
      setLesson(staticLesson)
      setIsLoading(false)
      setError(null)
      return
    }

    let active = true
    setIsLoading(true)
    setError(null)
    setLesson(null)

    async function load() {
      try {
        const details = await fetchLessonDetails(lessonId)
        if (!active) return
        setLesson(details)
      } catch (err) {
        if (!active) return
        setError(err)
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [lessonId, staticLesson])

  const errorInfo = error ? getErrorMessage(error) : null

  return (
    <aside aria-labelledby="detalhes-aula-titulo" className="card p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h3 id="detalhes-aula-titulo" className="text-lg font-semibold">
            Detalhes da aula
          </h3>
          <p className="text-sm text-[var(--muted)]">Informações da aula selecionada.</p>
        </div>
        <Button ref={closeRef} variant="secondary" onClick={onClose}>
          Fechar detalhes
        </Button>
      </div>

      <div className="mt-4" aria-live="polite">
        {isLoading ? (
          <p className="text-sm text-[var(--muted)]">Carregando detalhes da aula...</p>
        ) : null}

        {!isLoading && errorInfo ? (
          <Notice variant="error" title={errorInfo.title}>
            {errorInfo.message}
          </Notice>
        ) : null}

        {!isLoading && !error && lesson ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                Aluno
              </dt>
              <dd className="mt-1 text-sm text-[var(--ink)]">{lesson.alunoNome}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                Modalidade
              </dt>
              <dd className="mt-1 text-sm text-[var(--ink)]">{lesson.modalidade}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                Início
              </dt>
              <dd className="mt-1 text-sm text-[var(--ink)]">{formatDateTime(lesson.inicioEm)}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">Fim</dt>
              <dd className="mt-1 text-sm text-[var(--ink)]">{formatDateTime(lesson.fimEm)}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                Horário
              </dt>
              <dd className="mt-1 text-sm text-[var(--ink)]">{formatLessonTimeRange(lesson)}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                Status
              </dt>
              <dd className="mt-1">
                <Badge variant={LESSON_STATUS_VARIANTS[lesson.status]}>
                  {LESSON_STATUS_LABELS[lesson.status]}
                </Badge>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                Observações
              </dt>
              <dd className="mt-1 text-sm text-[var(--ink)]">
                {lesson.observacoes?.trim() || 'Sem observações.'}
              </dd>
            </div>
          </dl>
        ) : null}
      </div>
    </aside>
  )
}
