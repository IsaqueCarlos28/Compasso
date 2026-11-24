import type { CurrentUser, LoginRequest, RegisterRequest } from '../../types/auth'
import { apiRequest } from './client'

export function getCurrentUser() {
  return apiRequest<CurrentUser>('/auth/me')
}

export function login(data: LoginRequest) {
  return apiRequest<void>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function register(data: RegisterRequest) {
  return apiRequest<void>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function logout() {
  return apiRequest<void>('/auth/logout', { method: 'POST' })
}

export function verifyEmail(token: string) {
  return apiRequest<void>('/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ token }),
  })
}

export function resendVerificationEmail(email: string) {
  return apiRequest<void>('/auth/verification/resend', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export function requestPasswordRecovery(email: string) {
  return apiRequest<void>('/auth/password-recovery', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export function confirmPasswordRecovery(token: string, novaSenha: string) {
  return apiRequest<void>('/auth/password-recovery/confirm', {
    method: 'POST',
    body: JSON.stringify({ token, novaSenha }),
  })
}
