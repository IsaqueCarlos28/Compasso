export type ModalidadeFormato = 'INDIVIDUAL' | 'GRUPO' | 'PERSONALIZADO'

export interface ModalidadeAdministrativa {
  id: string
  nome: string
  formato: ModalidadeFormato
  descricao: string | null
  valor: number | null
  valorAtualizadoEm: string | null
  duracaoMinutos: number | null
  publicada: boolean
}

export interface ModalidadePublicada {
  id: string
  nome: string
  formato: ModalidadeFormato
  descricao: string | null
  valor: number | null
  valorAtualizadoEm: string | null
  duracaoMinutos: number | null
  publicada: true
}

export interface PublicProfile {
  id: string
  slug: string
  titulo: string | null
  apresentacao: string | null
  fotoUrl: string | null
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
  formato: ModalidadeFormato
  descricao: string | null
  valor: number | null
  duracaoMinutos: number | null
  publicada: boolean
}

export interface PublicProfilePublicationRequest {
  slug: string
  titulo: string | null
  apresentacao: string | null
  fotoUrl: string | null
  whatsappNumero: string | null
  whatsappMensagem: string | null
  mostrarValores: boolean
  emailContato: string | null
  telefoneContato: string | null
  instagramUrl: string | null
  modalidades: ModalidadePublicacao[]
}

export interface PublicProfilePhotoUploadResponse {
  fotoUrl: string
}

export interface PublicPage {
  nome: string
  razaoSocial: string
  cnpj: string
  titulo: string | null
  apresentacao: string | null
  /** Opcional: usado quando o perfil público tiver uma foto disponível. */
  fotoUrl?: string | null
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
