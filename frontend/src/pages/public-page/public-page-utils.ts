import type { ModalidadeFormato, ModalidadePublicada } from '../../types/public-page'

export function buildWhatsAppUrl(numero: string | null, mensagem: string | null) {
  const digits = (numero ?? '').replace(/\D/g, '')
  if (!digits) return null
  const text = mensagem?.trim()
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${digits}${query}`
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function initialsFromName(nome: string) {
  const parts = nome.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  if (!first) return '?'
  if (parts.length === 1) return first.slice(0, 2).toUpperCase()
  const last = parts[parts.length - 1] ?? first
  return `${first[0]}${last[0]}`.toUpperCase()
}

export function formatCnpj(cnpj: string) {
  const digits = cnpj.replace(/\D/g, '')
  if (digits.length !== 14) return cnpj
  return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')
}

export function formatDuracao(minutos: number) {
  return `${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`
}

export function formatDuracaoCurta(minutos: number) {
  return `${minutos} min`
}

export function formatDuracoes(duracoes: number[], curta = false) {
  const formatar = curta ? formatDuracaoCurta : formatDuracao
  return duracoes.map(formatar).join(' · ')
}

export function normalizeInstagramUrl(url: string) {
  const trimmed = url.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const handle = trimmed.replace(/^@/, '')
  return `https://instagram.com/${handle}`
}

export function instagramHandle(url: string) {
  const trimmed = url.trim()
  try {
    const parsed = new URL(normalizeInstagramUrl(trimmed))
    if (parsed.hostname.replace(/^www\./, '').includes('instagram.com')) {
      const handle = parsed.pathname.split('/').filter(Boolean)[0]
      if (handle) return `@${handle}`
    }
  } catch {
    // Usa o valor original quando não for possível interpretar a URL.
  }
  return trimmed.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

export function telefoneHref(telefone: string) {
  const digits = telefone.replace(/\D/g, '')
  return digits ? `tel:${digits}` : null
}

export const FORMATO_LABEL: Record<ModalidadeFormato, string> = {
  INDIVIDUAL: 'Aula individual',
  GRUPO: 'Aula em grupo',
  PERSONALIZADO: 'Formato personalizado',
}

export const FORMATO_DESCRICAO: Record<ModalidadeFormato, string> = {
  INDIVIDUAL: 'Atenção total ao seu ritmo, com o conteúdo ajustado aos seus objetivos.',
  GRUPO: 'Aprenda junto com outras pessoas, compartilhando dúvidas e experiências.',
  PERSONALIZADO: 'Formato combinado com o professor para atender objetivos específicos.',
}

export interface FormatoAgrupado {
  formato: ModalidadeFormato
  duracoes: number[]
}

const ORDEM_FORMATOS: ModalidadeFormato[] = ['INDIVIDUAL', 'GRUPO', 'PERSONALIZADO']

export function agruparPorFormato(modalidades: ModalidadePublicada[]): FormatoAgrupado[] {
  const porFormato = new Map<ModalidadeFormato, Set<number>>()
  for (const modalidade of modalidades) {
    if (!porFormato.has(modalidade.formato)) porFormato.set(modalidade.formato, new Set())
    if (modalidade.duracaoMinutos) porFormato.get(modalidade.formato)?.add(modalidade.duracaoMinutos)
  }
  return ORDEM_FORMATOS.filter((formato) => porFormato.has(formato)).map((formato) => ({
    formato,
    duracoes: [...(porFormato.get(formato) ?? [])].sort((a, b) => a - b),
  }))
}
