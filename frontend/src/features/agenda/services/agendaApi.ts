import { apiRequest } from '../../../services/api'
import type { AgendaLessonStatus } from '../types'
import type {
  AlunoResumoApi,
  AulaApi,
  ListAulasParams,
  ModalidadeResumoApi,
  PageResponse,
} from '../types/api'

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export async function listAulas(params: ListAulasParams): Promise<PageResponse<AulaApi>> {
  const query = buildQuery({
    inicio: params.inicio,
    fim: params.fim,
    alunoId: params.alunoId,
    status: params.status,
    page: params.page,
    size: params.size,
  })
  return apiRequest<PageResponse<AulaApi>>(`/aulas${query}`)
}

export async function getAula(aulaId: string): Promise<AulaApi> {
  return apiRequest<AulaApi>(`/aulas/${encodeURIComponent(aulaId)}`)
}

export async function getAlunoNome(alunoId: string): Promise<AlunoResumoApi | null> {
  try {
    return await apiRequest<AlunoResumoApi>(`/alunos/${encodeURIComponent(alunoId)}`)
  } catch {
    return null
  }
}

export async function listAlunosResumo(): Promise<AlunoResumoApi[]> {
  const query = buildQuery({ page: 0, size: 100, ativo: true })
  const response = await apiRequest<PageResponse<AlunoResumoApi>>(`/alunos${query}`)
  return response.content
}

interface PublicProfileModalidade {
  id: string
  nome: string
}

interface PublicProfileResponse {
  modalidades?: PublicProfileModalidade[]
}

export async function listModalidadesResumo(): Promise<ModalidadeResumoApi[]> {
  try {
    const profile = await apiRequest<PublicProfileResponse>('/publico/perfil')
    return (profile.modalidades ?? []).map((item) => ({ id: item.id, nome: item.nome }))
  } catch {
    return []
  }
}

export type { AgendaLessonStatus }
