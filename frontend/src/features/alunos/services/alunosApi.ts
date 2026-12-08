import { apiDownload, apiRequest } from '../../../services/api'
import type { ModalidadeGestaoApi } from '../../../types/modalidade'
import type {
  AlunoApi,
  AlunoCreateApi,
  AlunoListItemApi,
  AlunoPatchApi,
  AnonimizacaoPreviaApi,
  AulaHistoricoApi,
  CobrancaApi,
  CobrancaPrevistaApi,
  InativacaoPreviaApi,
  InativacaoResultadoApi,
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

export async function listAlunos(params: ListAlunosParams = {}): Promise<PageResponse<AlunoListItemApi>> {
  const query = buildQuery({
    page: params.page,
    size: params.size,
    nome: params.nome,
    ativo: params.ativo,
  })
  return apiRequest<PageResponse<AlunoListItemApi>>(`/alunos${query}`)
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

/** Lista o catálogo interno de modalidades do professor autenticado. */
export async function listModalidadesCatalogo(): Promise<ModalidadeGestaoApi[]> {
  return apiRequest<ModalidadeGestaoApi[]>('/professor/modalidades')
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

export async function listCobrancasPrevistasPlano(planoId: string, quantidade?: number): Promise<CobrancaPrevistaApi[]> {
  const query = buildQuery({ quantidade })
  return apiRequest<CobrancaPrevistaApi[]>(`/planos/${encodeURIComponent(planoId)}/cobrancas-previstas${query}`)
}

export async function previewInativacaoAluno(alunoId: string): Promise<InativacaoPreviaApi> {
  return apiRequest<InativacaoPreviaApi>(`/alunos/${encodeURIComponent(alunoId)}/inativacao/previa`)
}

export async function inativarAluno(alunoId: string): Promise<InativacaoResultadoApi> {
  return apiRequest<InativacaoResultadoApi>(`/alunos/${encodeURIComponent(alunoId)}/inativacao`, {
    method: 'POST',
  })
}

export async function reativarAluno(alunoId: string): Promise<void> {
  await apiRequest<void>(`/alunos/${encodeURIComponent(alunoId)}/reativacao`, {
    method: 'POST',
  })
}

export async function exportarAlunoCsv(alunoId: string, senha: string): Promise<{ blob: Blob; filename: string | null }> {
  return apiDownload(`/alunos/${encodeURIComponent(alunoId)}/exportacao`, {
    method: 'POST',
    body: JSON.stringify({ senha }),
  })
}

export async function previewAnonimizacaoAluno(alunoId: string): Promise<AnonimizacaoPreviaApi> {
  return apiRequest<AnonimizacaoPreviaApi>(`/alunos/${encodeURIComponent(alunoId)}/anonimizacao/previa`)
}

export async function anonimizarAluno(alunoId: string, senha: string): Promise<void> {
  await apiRequest<void>(`/alunos/${encodeURIComponent(alunoId)}/anonimizacao`, {
    method: 'POST',
    body: JSON.stringify({ senha, confirmar: true }),
  })
}
