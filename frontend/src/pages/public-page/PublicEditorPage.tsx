import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { getProfessorProfile } from '../../services/api/professor'
import { getPublicProfile } from '../../services/api/public-page'
import type { ApiError } from '../../types/api'
import type { ProfessorProfile } from '../../types/professor'
import type { FormatoDivulgacao, ModalidadeAdministrativa, PublicProfile } from '../../types/public-page'
import { useSession } from '../../app/providers/sessionContext'
import { clearPublicPageDraft, loadPublicPageDraft, savePublicPageDraft, type PublicPageDraftData, type PublicPageDraftModality } from './publicPageDraft'

type EditorModality = PublicPageDraftModality

interface EditorState {
  slug: string
  titulo: string
  apresentacao: string
  whatsappNumero: string
  whatsappMensagem: string
  mostrarValores: boolean
  emailContato: string
  telefoneContato: string
  instagramUrl: string
  modalidades: EditorModality[]
}

function createKey() {
  return globalThis.crypto?.randomUUID?.() ?? `mod-${Math.random().toString(36).slice(2)}`
}

function toEditorModality(mod: ModalidadeAdministrativa): EditorModality {
  return {
    key: mod.id || createKey(),
    id: mod.id,
    nome: mod.nome,
    descricao: mod.descricao ?? '',
    valorReferencia: mod.valorReferencia == null ? '' : String(mod.valorReferencia),
    formatosPublicos: (mod.formatosPublicos ?? []) as FormatoDivulgacao[],
    duracaoMinutos: mod.duracaoMinutos == null ? '' : String(mod.duracaoMinutos),
    publicada: mod.publicada,
  }
}

function fromProfile(profile: PublicProfile): EditorState {
  return {
    slug: profile.slug ?? '',
    titulo: profile.titulo ?? '',
    apresentacao: profile.apresentacao ?? '',
    whatsappNumero: profile.whatsappNumero ?? '',
    whatsappMensagem: profile.whatsappMensagem ?? '',
    mostrarValores: profile.mostrarValores,
    emailContato: profile.emailContato ?? '',
    telefoneContato: profile.telefoneContato ?? '',
    instagramUrl: profile.instagramUrl ?? '',
    modalidades: (profile.modalidades ?? []).map(toEditorModality),
  }
}

function emptyModality(): EditorModality {
  return { key: createKey(), nome: '', descricao: '', valorReferencia: '', formatosPublicos: ['PARTICULAR'], duracaoMinutos: '', publicada: true }
}

function normalizeName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
}

function hasDuplicateName(modalidades: EditorModality[], candidate: string, ignoreKey?: string): boolean {
  const n = normalizeName(candidate)
  if (!n) return false
  return modalidades.some((m) => m.key !== ignoreKey && normalizeName(m.nome) === n)
}

function normalizeMoney(value: string): number | null | 'invalid' {
  const trimmed = value.trim()
  if (!trimmed) return null
  const normalized = trimmed.replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return 'invalid'
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed) || parsed < 0) return 'invalid'
  return parsed
}

function normalizeDuration(value: string): number | null | 'invalid' {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (!/^\d+$/.test(trimmed)) return 'invalid'
  const parsed = Number(trimmed)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 32767) return 'invalid'
  return parsed
}

function validate(editor: EditorState): Record<string, string> {
  const errors: Record<string, string> = {}
  const slug = editor.slug.trim()
  if (!slug) errors.slug = 'Informe o final do link da sua página.'
  if (slug.length > 120) errors.slug = 'O final do link deve ter no máximo 120 caracteres.'
  if (slug && ['perfil', 'indicadores'].includes(slug)) errors.slug = `O final "${slug}" é usado pelo Compasso. Escolha outro.`
  if (editor.whatsappNumero && !/^\d+$/.test(editor.whatsappNumero.trim())) errors.whatsappNumero = 'Use apenas números.'
  if (editor.emailContato && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editor.emailContato.trim())) errors.emailContato = 'Informe um e-mail válido.'
  editor.modalidades.forEach((mod, index) => {
    if (!mod.nome.trim()) errors[`mod-${index}-nome`] = 'Nome obrigatório.'
    if (!mod.formatosPublicos || mod.formatosPublicos.length === 0) errors[`mod-${index}-formatos`] = 'Selecione ao menos um tipo (Particular e/ou Grupo).'
    const valor = normalizeMoney(mod.valorReferencia)
    if (valor === 'invalid') errors[`mod-${index}-valor`] = 'Informe um valor de zero ou mais, com até 2 casas depois da vírgula.'
    const dur = normalizeDuration(mod.duracaoMinutos)
    if (dur === 'invalid') errors[`mod-${index}-duracao`] = 'Informe a duração em minutos, de 1 a 32767.'
  })
  return errors
}

function toDraft(ownerId: string, editor: EditorState): PublicPageDraftData {
  return { version: 2, ownerId, savedAt: new Date().toISOString(), editor }
}

export function PublicEditorPage() {
  const { user } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const ownerId = user?.id ?? ''
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [lastPublished, setLastPublished] = useState<EditorState | null>(null)
  const [isPublished, setIsPublished] = useState(false)
  const [, setProfessor] = useState<ProfessorProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [storageNotice, setStorageNotice] = useState<string | null>(null)
  const [localNotice, setLocalNotice] = useState<string | null>(null)
  const [copyFeedback, setCopyFeedback] = useState(false)
  const [pendingFocusKey, setPendingFocusKey] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!ownerId) return
      setLoading(true)
      setLoadError(null)
      try {
        const [profile, prof] = await Promise.all([getPublicProfile(), getProfessorProfile()])
        if (!active) return
        setProfessor(prof)
        const published = fromProfile(profile)
        setLastPublished(published)
        setIsPublished(profile.publicado)
        const local = loadPublicPageDraft(ownerId)
        if (local.error) setStorageNotice(local.error)
        if (local.draft) {
          setEditor(local.draft.editor)
          setLocalNotice('Rascunho carregado. Ele ainda não foi publicado.')
        } else {
          setEditor(published)
        }
      } catch (err) {
        if (!active) return
        const apiError = err as ApiError
        setLoadError(apiError?.problem?.detail ?? 'Não foi possível carregar a página pública.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [ownerId])

  useEffect(() => {
    const state = location.state as { published?: boolean; discarded?: boolean } | null
    if (state?.published) {
      setLocalNotice('Página pública publicada com sucesso. O rascunho foi apagado.')
      if (ownerId) void getPublicProfile().then((p) => {
        const next = fromProfile(p)
        setEditor(next)
        setLastPublished(next)
        setIsPublished(p.publicado)
      }).catch(() => {})
      navigate(location.pathname, { replace: true, state: {} })
    } else if (state?.discarded) {
      setLocalNotice('Rascunho descartado. A versão pública atual foi mantida.')
      if (ownerId) {
        void getPublicProfile().then((p) => {
          const next = fromProfile(p)
          setEditor(next)
          setLastPublished(next)
          setIsPublished(p.publicado)
        }).catch(() => {})
        clearPublicPageDraft(ownerId)
      }
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location, navigate, ownerId])

  useEffect(() => {
    if (!ownerId || !editor || loading) return
    const result = savePublicPageDraft(toDraft(ownerId, editor))
    if (result.error) setStorageNotice(result.error)
  }, [ownerId, editor, loading])

  useEffect(() => {
    if (!pendingFocusKey) return
    const card = document.getElementById(`mod-card-${pendingFocusKey}`)
    const input = document.getElementById(`mod-nome-${pendingFocusKey}`) as HTMLInputElement | null
    if (!card && !input) return
    try {
      card?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch {
      // jsdom/ambientes sem scrollIntoView completo: mantém o foco.
    }
    try {
      input?.focus({ preventScroll: true })
    } catch {
      input?.focus()
    }
    setPendingFocusKey(null)
  }, [pendingFocusKey, editor?.modalidades])

  const duplicateNames = useMemo(() => {
    if (!editor) return new Set<string>()
    const seen = new Map<string, string>()
    const dupKeys = new Set<string>()
    for (const m of editor.modalidades) {
      const n = normalizeName(m.nome)
      if (!n) continue
      if (seen.has(n)) { dupKeys.add(seen.get(n)!); dupKeys.add(m.key) } else { seen.set(n, m.key) }
    }
    return dupKeys
  }, [editor])

  const isDirty = useMemo(
    () => !lastPublished || JSON.stringify(editor) !== JSON.stringify(lastPublished),
    [editor, lastPublished],
  )
  const publicUrl = editor?.slug.trim()
    ? `${window.location.origin}/p/${editor.slug.trim()}`
    : ''

  if (loading || !editor) {
    return <Card title="Página pública"><p className="text-sm text-[var(--muted)]">{loadError ?? 'Carregando...'}</p></Card>
  }

  function updateField<K extends keyof EditorState>(field: K, value: EditorState[K]) {
    setEditor((current) => (current ? { ...current, [field]: value } : current))
  }
  function updateModality(key: string, patch: Partial<EditorModality>) {
    setEditor((current) => current ? { ...current, modalidades: current.modalidades.map((m) => m.key === key ? { ...m, ...patch } : m) } : current)
  }
  function removeModality(key: string) {
    setEditor((current) => current ? { ...current, modalidades: current.modalidades.filter((m) => m.key !== key) } : current)
  }
  function addModality() {
    const nova = emptyModality()
    setPendingFocusKey(nova.key)
    setEditor((current) => current ? { ...current, modalidades: [...current.modalidades, nova] } : current)
  }
  function addModalityCopy() {
    const name = window.prompt('Nome do serviço para incluir na página pública (cópia independente):')
    if (name == null) return
    const trimmed = name.trim()
    if (!trimmed) return
    if (editor && hasDuplicateName(editor.modalidades, trimmed)) {
      const ok = window.confirm(`Já existe uma cópia com o nome "${trimmed}" (mesmo com diferença de maiúsculas ou espaços). Deseja criar outra cópia mesmo assim?`)
      if (!ok) return
    }
    const next = { ...emptyModality(), nome: trimmed }
    setPendingFocusKey(next.key)
    setEditor((current) => current ? { ...current, modalidades: [...current.modalidades, next] } : current)
  }
  async function handleCopyLink() {
    if (!publicUrl) return
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopyFeedback(true)
      window.setTimeout(() => setCopyFeedback(false), 2000)
    } catch {
      setCopyFeedback(false)
    }
  }
  function handleOpenPublicPage() {
    if (!publicUrl) return
    window.open(publicUrl, '_blank', 'noopener,noreferrer')
  }
  function toggleFormato(key: string, formato: FormatoDivulgacao, checked: boolean) {
    setEditor((current) => {
      if (!current) return current
      return {
        ...current,
        modalidades: current.modalidades.map((m) => {
          if (m.key !== key) return m
          const set = new Set(m.formatosPublicos)
          if (checked) set.add(formato); else set.delete(formato)
          return { ...m, formatosPublicos: Array.from(set) as FormatoDivulgacao[] }
        }),
      }
    })
  }
  function handlePreview(event: FormEvent) {
    event.preventDefault()
    setLocalNotice(null)
    if (!editor) return
    const errs = validate(editor)
    setFieldErrors(errs)
    if (Object.keys(errs).length > 0) {
      setLocalNotice('Corrija os campos destacados antes de abrir a prévia.')
      return
    }
    if (!ownerId) return
    const result = savePublicPageDraft(toDraft(ownerId, editor))
    if (result.error) setStorageNotice(result.error)
    navigate('/app/pagina-publica/previa')
  }
  function handleDiscardLocal() {
    if (!ownerId) return
    const ok = window.confirm('Descartar o rascunho? A versão pública atual será mantida.')
    if (!ok) return
    clearPublicPageDraft(ownerId)
    void getPublicProfile().then((p) => { setEditor(fromProfile(p)); setLocalNotice('Rascunho descartado. A versão pública atual foi mantida.'); }).catch(() => {
      setLocalNotice('Rascunho descartado.')
      setEditor((curr) => curr)
    })
  }

  return (
    <div className="space-y-4">
      <Card title="Página pública" description="Edite o conteúdo, guarde um rascunho neste navegador e veja a prévia antes de publicar. A publicação só acontece quando você confirmar na prévia.">
        {storageNotice ? <Notice variant="warning" className="mb-3">{storageNotice}</Notice> : null}
        {localNotice ? <Notice variant={localNotice.includes('sucesso') ? 'success' : 'info'} className="mb-3">{localNotice}</Notice> : null}
        {loadError ? <Notice variant="error" title="Erro ao carregar">{loadError}</Notice> : null}

        <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <p className="field-label">Link da sua página</p>
          <p className="text-sm break-all text-[var(--text)]">
            {publicUrl || 'Preencha o final do link para criar o endereço da sua página.'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={() => void handleCopyLink()} disabled={!publicUrl}>
              {copyFeedback ? 'Link copiado!' : 'Copiar link'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={handleOpenPublicPage}
              disabled={!isPublished || isDirty || !editor.slug.trim()}
              title={!isPublished || isDirty ? 'Publique as alterações para abrir o link atualizado' : undefined}
            >
              Abrir página
            </Button>
          </div>
          {(!isPublished || isDirty) ? (
            <p className="help-text">Publique as alterações para abrir o link atualizado.</p>
          ) : null}
        </div>

        <form className="space-y-6" onSubmit={handlePreview} noValidate>
          <section className="space-y-4" aria-labelledby="sec-conteudo">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Seção 1</p>
              <h2 id="sec-conteudo" className="text-lg font-semibold text-[var(--text)]">Conteúdo da página</h2>
              <p className="text-sm text-[var(--muted)]">Defina como sua página será apresentada ao público.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Final do link da página" value={editor.slug} onChange={(e) => updateField('slug', e.target.value)} error={fieldErrors.slug} required maxLength={120} helpText="Aparece depois de /p/ no endereço. Não use 'perfil' nem 'indicadores'." />
              <Input label="Título" value={editor.titulo} onChange={(e) => updateField('titulo', e.target.value)} maxLength={150} />
            </div>
            <label className="block">
              <span className="field-label">Apresentação</span>
              <textarea className="input min-h-28" value={editor.apresentacao} onChange={(e) => updateField('apresentacao', e.target.value)} />
            </label>
          </section>

          <hr className="border-[var(--border)]" />

          <section className="space-y-4" aria-labelledby="sec-contato">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Seção 2</p>
              <h2 id="sec-contato" className="text-lg font-semibold text-[var(--text)]">Contatos</h2>
              <p className="text-sm text-[var(--muted)]">Campos vazios não aparecem na página pública.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="E-mail de contato público" type="email" value={editor.emailContato} onChange={(e) => updateField('emailContato', e.target.value)} error={fieldErrors.emailContato} maxLength={254} />
              <Input label="Telefone de contato público" value={editor.telefoneContato} onChange={(e) => updateField('telefoneContato', e.target.value)} maxLength={30} />
              <Input label="Instagram (link do perfil)" value={editor.instagramUrl} onChange={(e) => updateField('instagramUrl', e.target.value)} maxLength={500} placeholder="https://instagram.com/seu.perfil" />
              <Input label="WhatsApp (somente números)" value={editor.whatsappNumero} onChange={(e) => updateField('whatsappNumero', e.target.value)} error={fieldErrors.whatsappNumero} maxLength={20} placeholder="5511999999999" />
            </div>
            <Input label="Mensagem padrão do WhatsApp" value={editor.whatsappMensagem} onChange={(e) => updateField('whatsappMensagem', e.target.value)} maxLength={500} helpText="Opcional. Será preenchida no link do WhatsApp." />
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={editor.mostrarValores} onChange={(e) => updateField('mostrarValores', e.target.checked)} />
              <span>Mostrar valores na página pública. Quando desligado, os valores ficam salvos como referência, mas a página pública não os exibe.</span>
            </label>
          </section>

          <hr className="border-[var(--border)]" />

          <section className="space-y-4" aria-labelledby="sec-servicos">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Seção 3</p>
                <h2 id="sec-servicos" className="text-lg font-semibold text-[var(--text)]">Serviços publicados</h2>
                <p className="text-sm text-[var(--muted)]">Cada item é uma cópia independente para divulgação. Editar ou remover aqui não altera sua lista de modalidades.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" onClick={addModalityCopy}>Incluir serviço (cópia)</Button>
                <Button type="button" variant="ghost" onClick={addModality}>Adicionar item em branco</Button>
              </div>
            </div>

            {duplicateNames.size > 0 ? (
              <Notice variant="warning" title="Possível duplicidade de nome">
                Há serviços com o mesmo nome. Isso é permitido, mas confira se foi de propósito.
              </Notice>
            ) : null}

            {editor.modalidades.length === 0 ? <Notice variant="info">Nenhum serviço na página. Você pode publicar sem serviços.</Notice> : null}

            {editor.modalidades.map((mod, index) => (
              <div key={mod.key} id={`mod-card-${mod.key}`} className="rounded-xl border border-[var(--border)] p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--muted)]">Serviço {index + 1}{mod.nome.trim() ? ` — ${mod.nome.trim()}` : ''}</p>
                  {duplicateNames.has(mod.key) ? <span className="text-xs font-semibold text-amber-700">Nome duplicado</span> : null}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input id={`mod-nome-${mod.key}`} label="Nome do serviço" value={mod.nome} onChange={(e) => updateModality(mod.key, { nome: e.target.value })} error={fieldErrors[`mod-${index}-nome`]} maxLength={100} required />
                  <div>
                    <span className="field-label">Tipos de divulgação</span>
                    <div className="mt-2 flex flex-wrap gap-4 text-sm">
                      <label className="inline-flex items-center gap-2"><input type="checkbox" checked={mod.formatosPublicos.includes('PARTICULAR')} onChange={(e) => toggleFormato(mod.key, 'PARTICULAR', e.target.checked)} /> Particular</label>
                      <label className="inline-flex items-center gap-2"><input type="checkbox" checked={mod.formatosPublicos.includes('GRUPO')} onChange={(e) => toggleFormato(mod.key, 'GRUPO', e.target.checked)} /> Grupo</label>
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-1">Servem só para divulgar. Não permitem agendar aulas em grupo na Agenda.</p>
                    {fieldErrors[`mod-${index}-formatos`] ? <p className="field-error">{fieldErrors[`mod-${index}-formatos`]}</p> : null}
                  </div>
                </div>
                <label className="block">
                  <span className="field-label">Descrição</span>
                  <textarea className="input min-h-20" value={mod.descricao} onChange={(e) => updateModality(mod.key, { descricao: e.target.value })} maxLength={500} />
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input label="Valor de referência (R$)" value={mod.valorReferencia} onChange={(e) => updateModality(mod.key, { valorReferencia: e.target.value })} error={fieldErrors[`mod-${index}-valor`]} inputMode="decimal" />
                  <Input label="Duração (minutos)" value={mod.duracaoMinutos} onChange={(e) => updateModality(mod.key, { duracaoMinutos: e.target.value })} error={fieldErrors[`mod-${index}-duracao`]} inputMode="numeric" />
                  <label className="flex items-center gap-2 text-sm pt-7">
                    <input type="checkbox" checked={mod.publicada} onChange={(e) => updateModality(mod.key, { publicada: e.target.checked })} />
                    Publicado na página
                  </label>
                </div>
                <div className="flex justify-end">
                  <Button type="button" variant="ghost" onClick={() => removeModality(mod.key)}>Remover cópia</Button>
                </div>
                <p className="text-xs text-[var(--muted)]">Remover a cópia afeta apenas a página pública. Sua lista de modalidades não muda.</p>
              </div>
            ))}
          </section>

          <div className="flex flex-wrap gap-3">
            <Button type="submit">Pré-visualizar</Button>
            <Button type="button" variant="secondary" onClick={handleDiscardLocal}>Descartar rascunho</Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
