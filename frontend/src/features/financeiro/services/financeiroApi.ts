import { apiDownload, apiRequest } from '../../../services/api'
import type {
  CobrancaApi,
  CobrancaBaixaRequest,
  CobrancaExportacaoRequest,
  CobrancaResumoMensal,
  ListCobrancasParams,
  PageResponse,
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

export async function listCobrancas(params: ListCobrancasParams = {}): Promise<PageResponse<CobrancaApi>> {
  const query = buildQuery({
    mes: params.mes,
    status: params.status,
    alunoId: params.alunoId,
    alunoNome: params.alunoNome,
    page: params.page,
    size: params.size,
    sort: params.sort,
  })
  return apiRequest<PageResponse<CobrancaApi>>(`/cobrancas${query}`)
}

export async function getCobranca(cobrancaId: string): Promise<CobrancaApi> {
  return apiRequest<CobrancaApi>(`/cobrancas/${encodeURIComponent(cobrancaId)}`)
}

export async function baixarCobranca(
  cobrancaId: string,
  payload: CobrancaBaixaRequest,
): Promise<CobrancaApi> {
  return apiRequest<CobrancaApi>(`/cobrancas/${encodeURIComponent(cobrancaId)}/baixa`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function cancelarCobranca(cobrancaId: string): Promise<void> {
  await apiRequest<void>(`/cobrancas/${encodeURIComponent(cobrancaId)}/cancelamento`, {
    method: 'POST',
  })
}

export async function exportarCobrancasCsv(
  payload: CobrancaExportacaoRequest,
): Promise<{ blob: Blob; filename: string | null }> {
  return apiDownload('/cobrancas/exportacao', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function getCobrancaResumoMensal(mes: string): Promise<CobrancaResumoMensal> {
  const query = buildQuery({ mes })
  return apiRequest<CobrancaResumoMensal>(`/cobrancas/resumo${query}`)
}
