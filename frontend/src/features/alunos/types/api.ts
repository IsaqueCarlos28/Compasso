export interface ResponsavelLegalApi {
  nome: string
  contato: string
}

export interface ResponsavelLegalPatchApi {
  nome?: string | null
  contato?: string | null
}

export interface AlunoApi {
  id: string
  nome: string
  telefone: string | null
  email: string | null
  dataNascimento: string | null
  observacoes: string | null
  responsavelLegal: ResponsavelLegalApi | null
  ativo: boolean
}

export interface AlunoCreateApi {
  nome: string
  telefone: string
  dataNascimento: string
  email?: string | null
  observacoes?: string | null
  responsavelLegal?: ResponsavelLegalApi | null
}

export interface AlunoPatchApi {
  nome?: string
  telefone?: string
  dataNascimento?: string
  email?: string | null
  observacoes?: string | null
  responsavelLegal?: ResponsavelLegalPatchApi | null
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface ListAlunosParams {
  page?: number
  size?: number
  nome?: string
  ativo?: boolean
}
