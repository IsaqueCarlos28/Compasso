import { Button, Notice } from '../../../components/ui'
import type { AgendaLesson } from '../types'
import { getLessonDate, formatLessonTimeRange, LESSON_STATUS_LABELS } from '../utils/lessons'

interface PageMeta {
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

interface AgendaLessonListProps {
  lessons: AgendaLesson[]
  pageMeta: PageMeta | null
  isLoading: boolean
  isRefreshing: boolean
  error: unknown
  onRetry: () => void
  onPageChange: (page: number) => void
  onSelectLesson: (lesson: AgendaLesson) => void
  selectedLessonId: string | null
  getErrorMessage: (error: unknown) => { title: string; message: string }
}

function formatDate(isoDate: string) {
  const [y, m, d] = isoDate.split('-')
  if (!y || !m || !d) return isoDate
  return `${d}/${m}/${y}`
}

export function AgendaLessonList({
  lessons,
  pageMeta,
  isLoading,
  isRefreshing,
  error,
  onRetry,
  onPageChange,
  onSelectLesson,
  selectedLessonId,
  getErrorMessage,
}: AgendaLessonListProps) {
  const sorted = [...lessons].sort((a, b) => {
    const da = new Date(a.inicioEm).getTime()
    const db = new Date(b.inicioEm).getTime()
    if (da !== db) return da - db
    return a.id.localeCompare(b.id)
  })

  return (
    <section aria-labelledby="agenda-lista-titulo" className="card p-5 sm:p-6">
      <div className="mb-4 space-y-1">
        <h3 id="agenda-lista-titulo" className="text-lg font-semibold">Lista de aulas</h3>
        <p className="text-sm text-[var(--muted)]">Aulas do período selecionado, com navegação independente.</p>
      </div>

      {isLoading ? (
        <output aria-live="polite" className="block rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--muted)]">
          Carregando lista de aulas...
        </output>
      ) : null}

      {isRefreshing && !isLoading ? (
        <output aria-live="polite" className="block rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--muted)]">
          Atualizando lista...
        </output>
      ) : null}

      {error ? (() => {
        const e = getErrorMessage(error)
        return (
          <Notice variant="error" title={e.title}>
            <p>{e.message}</p>
            <div className="mt-3"><Button variant="secondary" onClick={onRetry}>Tentar novamente</Button></div>
          </Notice>
        )
      })() : null}

      {!isLoading && !error && sorted.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
          Nenhuma aula encontrada para os filtros e período selecionados.
        </p>
      ) : null}

      {!isLoading && !error && sorted.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-[var(--muted)]">
                <th className="py-2 pr-3 font-semibold">Data</th>
                <th className="py-2 pr-3 font-semibold">Horário</th>
                <th className="py-2 pr-3 font-semibold">Aluno</th>
                <th className="py-2 pr-3 font-semibold">Modalidade</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((lesson) => (
                <tr key={lesson.id} className={`border-b border-[var(--border)] ${selectedLessonId === lesson.id ? 'bg-[var(--surface-muted)]' : ''}`}>
                  <td className="py-2 pr-3 whitespace-nowrap">{formatDate(getLessonDate(lesson))}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{formatLessonTimeRange(lesson)}</td>
                  <td className="py-2 pr-3">{lesson.alunoNome}</td>
                  <td className="py-2 pr-3">{lesson.modalidade}</td>
                  <td className="py-2 pr-3">{LESSON_STATUS_LABELS[lesson.status]}</td>
                  <td className="py-2">
                    <Button variant="ghost" onClick={() => onSelectLesson(lesson)} aria-label={`Ver detalhes da aula de ${lesson.alunoNome} em ${formatDate(getLessonDate(lesson))} ${formatLessonTimeRange(lesson)}`}>
                      Detalhes
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {!isLoading && !error && pageMeta ? (
        <nav aria-label="Paginação da lista de aulas" className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--muted)]" aria-live="polite">
            Página {pageMeta.totalPages === 0 ? 0 : pageMeta.page + 1} de {pageMeta.totalPages} · {pageMeta.totalElements} {pageMeta.totalElements === 1 ? 'aula' : 'aulas'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => onPageChange(0)} disabled={pageMeta.first || pageMeta.totalPages === 0}>Primeira</Button>
            <Button variant="secondary" onClick={() => onPageChange(Math.max(0, pageMeta.page - 1))} disabled={pageMeta.first || pageMeta.totalPages === 0}>Anterior</Button>
            <Button variant="secondary" onClick={() => onPageChange(pageMeta.page + 1)} disabled={pageMeta.last || pageMeta.totalPages === 0}>Próxima</Button>
            <Button variant="secondary" onClick={() => onPageChange(Math.max(0, pageMeta.totalPages - 1))} disabled={pageMeta.last || pageMeta.totalPages === 0}>Última</Button>
          </div>
        </nav>
      ) : null}
    </section>
  )
}
