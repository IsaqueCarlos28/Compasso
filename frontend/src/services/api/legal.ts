import { apiRequest } from './client'

export interface AcceptLegalDocumentsRequest {
  termosVersao: string
  politicaVersao: string
}

export function acceptLegalDocuments(data: AcceptLegalDocumentsRequest) {
  return apiRequest<void>('/legal/acceptances', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}
