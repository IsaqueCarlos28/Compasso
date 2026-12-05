export type FormatoDivulgacao = 'PARTICULAR' | 'GRUPO'

export interface ModalidadeAdministrativa {
  id: string
  nome: string
  descricao: string | null
  valorReferencia: number | null
  formatosPublicos: FormatoDivulgacao[]
  duracaoMinutos: number | null
  publicada: boolean
}

export interface ModalidadePublicada {
  id: string
  nome: string
  descricao: string | null
  valorReferencia: number | null
  formatosPublicos: FormatoDivulgacao[]
  duracaoMinutos: number | null
  publicada: true
  /** Compatibilidade defensiva: presente apenas em payloads legados. */
  valorAtualizadoEm?: string | null
}

export interface PublicProfile {
  id: string
  slug: string
  titulo: string | null
  apresentacao: string | null
  whatsappNumero: string | null
  whatsappMensagem: string | null
  mostrarValores: boolean
  publicado: boolean
  publicadoEm?: string | null
  emailContato: string | null
  telefoneContato: string | null
  instagramUrl: string | null
  modalidades: ModalidadeAdministrativa[]
}

export interface ModalidadePublicacao {
  id?: string
  nome: string
  descricao: string | null
  valorReferencia: number | null
  formatosPublicos: FormatoDivulgacao[]
  duracaoMinutos: number | null
  publicada: boolean
}

export interface PublicProfilePublicationRequest {
  slug: string
  titulo: string | null
  apresentacao: string | null
  whatsappNumero: string | null
  whatsappMensagem: string | null
  mostrarValores: boolean
  emailContato: string | null
  telefoneContato: string | null
  instagramUrl: string | null
  modalidades: ModalidadePublicacao[]
}

export interface PublicPage {
  nome: string
  razaoSocial: string
  cnpj: string
  titulo: string | null
  apresentacao: string | null
  modalidades: ModalidadePublicada[]
  mostrarValores: boolean
  publicado: true
  emailContato: string | null
  telefoneContato: string | null
  instagramUrl: string | null
  whatsappNumero: string | null
  whatsappMensagem: string | null
}

export type PublicEventType = 'VISITA' | 'CLIQUE_WHATSAPP'
