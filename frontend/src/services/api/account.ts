import { apiDownload, apiRequest } from './client'

export async function exportAccount(senha: string) {
  return apiDownload('/account/exportacao', {
    method: 'POST',
    body: JSON.stringify({ senha }),
  })
}

export async function closeAccount(senha: string, confirmar: boolean): Promise<void> {
  await apiRequest<void>('/account/encerramento', {
    method: 'POST',
    body: JSON.stringify({ senha, confirmar }),
  })
}
