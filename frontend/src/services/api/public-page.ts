import type {
  PublicEventType,
  PublicPage,
  PublicProfile,
  PublicProfilePublicationRequest,
} from '../../types/public-page'
import { apiRequest } from './client'

export function getPublicProfile() {
  return apiRequest<PublicProfile>('/publico/perfil')
}

export function publishPublicProfile(payload: PublicProfilePublicationRequest) {
  return apiRequest<PublicProfile>('/publico/perfil/publicacao', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getPublicPage(slug: string) {
  return apiRequest<PublicPage>(`/publico/${encodeURIComponent(slug)}`)
}

export function registerPublicEvent(slug: string, tipo: PublicEventType) {
  return apiRequest<void>(`/publico/${encodeURIComponent(slug)}/eventos`, {
    method: 'POST',
    body: JSON.stringify({ tipo }),
  })
}
