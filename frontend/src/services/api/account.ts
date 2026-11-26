import { apiDownload } from './client'

export async function exportAccount(senha: string) {
  return apiDownload('/account/exportacao', {
    method: 'POST',
    body: JSON.stringify({ senha }),
  })
}
