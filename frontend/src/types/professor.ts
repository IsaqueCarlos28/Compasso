export interface ProfessorProfile {
  id: string
  nome: string
  razaoSocial: string
  cnpj: string
  emailContato: string | null
  telefoneContato: string | null
  instagramUrl: string | null
}

export interface ProfessorPatch {
  nome?: string
  razaoSocial?: string
}
