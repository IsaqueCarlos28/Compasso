import { apiRequest } from '../../../services/api'
import type {
  AlunoApi,
  AlunoCreateApi,
  AlunoPatchApi,
  AulaHistoricoApi,
  CobrancaApi,
  ListAlunosParams,
  PageResponse,
  PlanoApi,
  PlanoCreateApi,
  PlanoPatchApi,
} from '../types'

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export async function listAlunos(params: ListAlunosParams = {}): Promise<PageResponse<AlunoApi>> {
  const query = buildQuery({
    page: params.page,
    size: params.size,
    nome: params.nome,
    ativo: params.ativo,
  })
  return apiRequest<PageResponse<AlunoApi>>(`/alunos${query}`)
}

export async function createAluno(payload: AlunoCreateApi): Promise<AlunoApi> {
  return apiRequest<AlunoApi>('/alunos', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function getAluno(alunoId: string): Promise<AlunoApi> {
  return apiRequest<AlunoApi>(`/alunos/${encodeURIComponent(alunoId)}`)
}

export async function patchAluno(alunoId: string, payload: AlunoPatchApi): Promise<AlunoApi> {
  return apiRequest<AlunoApi>(`/alunos/${encodeURIComponent(alunoId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: JSON.stringify(payload),
  })
}

export async function listHistoricoAulas(
  alunoId: string,
  params: { page?: number; size?: number } = {},
): Promise<PageResponse<AulaHistoricoApi>> {
  const query = buildQuery({ page: params.page, size: params.size })
  return apiRequest<PageResponse<AulaHistoricoApi>>(
    `/alunos/${encodeURIComponent(alunoId)}/historico-aulas${query}`,
  )
}

export async function listPlanosAluno(alunoId: string): Promise<PlanoApi[]> {
  return apiRequest<PlanoApi[]>(`/alunos/${encodeURIComponent(alunoId)}/planos`)
}

export async function createPlano(alunoId: string, payload: PlanoCreateApi): Promise<PlanoApi> {
  return apiRequest<PlanoApi>(`/alunos/${encodeURIComponent(alunoId)}/planos`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function getPlano(planoId: string): Promise<PlanoApi> {
  return apiRequest<PlanoApi>(`/planos/${encodeURIComponent(planoId)}`)
}

export async function patchPlano(planoId: string, payload: PlanoPatchApi): Promise<PlanoApi> {
  return apiRequest<PlanoApi>(`/planos/${encodeURIComponent(planoId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: JSON.stringify(payload),
  })
}

export async function closePlano(planoId: string): Promise<void> {
  await apiRequest<void>(`/planos/${encodeURIComponent(planoId)}/encerramento`, {
    method: 'POST',
  })
}

export async function listCobrancasAluno(
  alunoId: string,
  params: { page?: number; size?: number } = {},
): Promise<PageResponse<CobrancaApi>> {
  const query = buildQuery({ page: params.page, size: params.size, alunoId })
  return apiRequest<PageResponse<CobrancaApi>>(`/cobrancas${query}`)
}
