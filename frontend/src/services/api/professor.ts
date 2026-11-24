import type { ProfessorPatch, ProfessorProfile } from '../../types/professor'
import { apiRequest } from './client'

export function getProfessorProfile() {
  return apiRequest<ProfessorProfile>('/professor')
}

export function patchProfessorProfile(patch: ProfessorPatch) {
  return apiRequest<ProfessorProfile>('/professor', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: JSON.stringify(patch),
  })
}
