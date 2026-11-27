import { apiRequest } from '../../../services/api'
import type { AlunoApi, AlunoCreateApi, AlunoPatchApi, ListAlunosParams, PageResponse } from '../types'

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
