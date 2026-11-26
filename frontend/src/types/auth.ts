export interface CurrentUser {
  id: string
  email: string
  emailVerificado: boolean
  termosAceitos: boolean
}

export interface LoginRequest {
  email: string
  senha: string
}

export interface RegisterRequest {
  email: string
  senha: string
  nome: string
  razaoSocial: string
  cnpj: string
  emailContato?: string | null
  telefoneContato?: string | null
}
