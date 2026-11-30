import { apiRequest } from '../../../services/api'
import type { AgendaLessonStatus } from '../types'
import type {
  AlunoResumoApi,
  AulaApi,
  AulaCancelamentoPreviewApi,
  AulaCreateApi,
  AulaCreationPreviewApi,
  AulaCreationResultApi,
  AulaPatchApi,
  AulaRemarcacaoApi,
  AulaStatusPatchApi,
  IndicadoresPublicosApi,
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
    sort: params.sort,
  })
  return apiRequest<PageResponse<AulaApi>>(`/aulas${query}`)
}

export async function getAula(aulaId: string): Promise<AulaApi> {
  return apiRequest<AulaApi>(`/aulas/${encodeURIComponent(aulaId)}`)
}

export async function getAlunoNome(alunoId: string): Promise<AlunoResumoApi | null> {
  try {
    return await apiRequest<AlunoResumoApi>(`/alunos/${encodeURIComponent(alunoId)}`)
  } catch (error) {
    const status = (error as { status?: number } | null)?.status
    // Ausência contratual: aluno não encontrado/no escopo. Demais falhas devem ser propagadas.
    if (status === 404) return null
    throw error
  }
}

export interface ListAlunosParams {
  page?: number
  size?: number
  nome?: string
  ativo?: boolean
}

export async function listAlunos(
  params: ListAlunosParams = {},
): Promise<PageResponse<AlunoResumoApi>> {
  const query = buildQuery({
    page: params.page ?? 0,
    size: params.size ?? 100,
    nome: params.nome,
    ativo: params.ativo,
  })
  return apiRequest<PageResponse<AlunoResumoApi>>(`/alunos${query}`)
}

export async function listAlunosResumo(): Promise<AlunoResumoApi[]> {
  const response = await listAlunos({ page: 0, size: 100, ativo: true })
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
  const profile = await apiRequest<PublicProfileResponse>('/publico/perfil')
  return (profile.modalidades ?? []).map((item) => ({ id: item.id, nome: item.nome }))
}

export async function previewAulaCreation(payload: AulaCreateApi): Promise<AulaCreationPreviewApi> {
  return apiRequest<AulaCreationPreviewApi>('/aulas/previa', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function createAulas(payload: AulaCreateApi): Promise<AulaCreationResultApi> {
  return apiRequest<AulaCreationResultApi>('/aulas', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function patchAula(aulaId: string, payload: AulaPatchApi): Promise<AulaApi> {
  return apiRequest<AulaApi>(`/aulas/${encodeURIComponent(aulaId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: JSON.stringify(payload),
  })
}

export async function rescheduleAula(aulaId: string, payload: AulaRemarcacaoApi): Promise<AulaApi> {
  return apiRequest<AulaApi>(`/aulas/${encodeURIComponent(aulaId)}/remarcacao`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function previewAulaCancellation(aulaId: string): Promise<AulaCancelamentoPreviewApi> {
  return apiRequest<AulaCancelamentoPreviewApi>(
    `/aulas/${encodeURIComponent(aulaId)}/cancelamento/previa`,
  )
}

export async function cancelAula(aulaId: string): Promise<void> {
  await apiRequest<void>(`/aulas/${encodeURIComponent(aulaId)}/cancelamento`, {
    method: 'POST',
  })
}

export async function updateAulaStatus(
  aulaId: string,
  payload: AulaStatusPatchApi,
): Promise<AulaApi> {
  return apiRequest<AulaApi>(`/aulas/${encodeURIComponent(aulaId)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: JSON.stringify(payload),
  })
}

export async function getIndicadoresPublicos(): Promise<IndicadoresPublicosApi> {
  return apiRequest<IndicadoresPublicosApi>('/publico/indicadores')
}

export type { AgendaLessonStatus }
