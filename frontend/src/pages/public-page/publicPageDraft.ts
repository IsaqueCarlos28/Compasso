export const PUBLIC_PAGE_DRAFT_VERSION = 2
export const PUBLIC_PAGE_DRAFT_PREFIX = 'compasso.public-page-draft.v2:'

export interface PublicPageDraftModality {
  key: string
  id?: string
  nome: string
  descricao: string
  valorReferencia: string
  formatosPublicos: Array<'PARTICULAR' | 'GRUPO'>
  duracaoMinutos: string
  publicada: boolean
}

export interface PublicPageDraftData {
  version: number
  ownerId: string
  savedAt: string
  editor: {
    slug: string
    titulo: string
    apresentacao: string
    whatsappNumero: string
    whatsappMensagem: string
    mostrarValores: boolean
    emailContato: string
    telefoneContato: string
    instagramUrl: string
    modalidades: PublicPageDraftModality[]
  }
}

const memoryDrafts = new Map<string, PublicPageDraftData>()

function keyFor(ownerId: string) {
  return `${PUBLIC_PAGE_DRAFT_PREFIX}${ownerId}`
}

function isString(v: unknown): v is string { return typeof v === 'string' }
function isBool(v: unknown): v is boolean { return typeof v === 'boolean' }

function isValidDraft(value: unknown): value is PublicPageDraftData {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  if (v.version !== PUBLIC_PAGE_DRAFT_VERSION) return false
  if (!isString(v.ownerId) || !v.ownerId) return false
  if (!isString(v.savedAt)) return false
  const editor = v.editor as Record<string, unknown> | undefined
  if (!editor || typeof editor !== 'object') return false
  const fields = ['slug','titulo','apresentacao','whatsappNumero','whatsappMensagem','emailContato','telefoneContato','instagramUrl'] as const
  for (const f of fields) if (!isString(editor[f])) return false
  if (!isBool(editor.mostrarValores)) return false
  if (!Array.isArray(editor.modalidades)) return false
  for (const m of editor.modalidades) {
    if (!m || typeof m !== 'object') return false
    const mm = m as Record<string, unknown>
    if (!isString(mm.key) || !isString(mm.nome) || !isString(mm.descricao) || !isString(mm.valorReferencia) || !isString(mm.duracaoMinutos)) return false
    if (mm.id !== undefined && !isString(mm.id)) return false
    if (!isBool(mm.publicada)) return false
    if (!Array.isArray(mm.formatosPublicos) || !mm.formatosPublicos.every((f) => f === 'PARTICULAR' || f === 'GRUPO')) return false
  }
  return true
}

export function loadPublicPageDraft(ownerId: string): { draft: PublicPageDraftData | null; usedMemory: boolean; error: string | null } {
  if (!ownerId) return { draft: null, usedMemory: false, error: null }
  const mem = memoryDrafts.get(ownerId)
  try {
    const raw = localStorage.getItem(keyFor(ownerId))
    if (!raw) {
      // clean legacy v1 key if present
      try { localStorage.removeItem(`compasso.public-page-draft.v1:${ownerId}`) } catch { /* ignore */ }
      return { draft: mem ?? null, usedMemory: !!mem && !raw, error: null }
    }
    const parsed = JSON.parse(raw) as unknown
    if (!isValidDraft(parsed) || parsed.ownerId !== ownerId) {
      localStorage.removeItem(keyFor(ownerId))
      return { draft: null, usedMemory: false, error: 'O rascunho salvo estava inválido e foi descartado.' }
    }
    memoryDrafts.set(ownerId, parsed)
    return { draft: parsed, usedMemory: false, error: null }
  } catch {
    if (mem) return { draft: mem, usedMemory: true, error: 'Não foi possível acessar o armazenamento local. Usando rascunho temporário desta sessão.' }
    try { localStorage.removeItem(keyFor(ownerId)) } catch { /* ignore */ }
    return { draft: null, usedMemory: false, error: 'Não foi possível acessar o armazenamento local.' }
  }
}

export function savePublicPageDraft(draft: PublicPageDraftData): { ok: boolean; usedMemory: boolean; error: string | null } {
  memoryDrafts.set(draft.ownerId, draft)
  try {
    localStorage.setItem(keyFor(draft.ownerId), JSON.stringify(draft))
    return { ok: true, usedMemory: false, error: null }
  } catch {
    return { ok: true, usedMemory: true, error: 'Não foi possível salvar no armazenamento local (indisponível ou sem espaço). O rascunho ficará disponível apenas nesta sessão.' }
  }
}

export function clearPublicPageDraft(ownerId: string): void {
  memoryDrafts.delete(ownerId)
  try {
    localStorage.removeItem(keyFor(ownerId))
    localStorage.removeItem(`compasso.public-page-draft.v1:${ownerId}`)
  } catch { /* ignore */ }
}

export function clearAllPublicPageDrafts(): void {
  memoryDrafts.clear()
  try {
    const toRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && (k.startsWith(PUBLIC_PAGE_DRAFT_PREFIX) || k.startsWith('compasso.public-page-draft.'))) toRemove.push(k)
    }
    toRemove.forEach((k) => localStorage.removeItem(k))
  } catch { /* ignore */ }
}
