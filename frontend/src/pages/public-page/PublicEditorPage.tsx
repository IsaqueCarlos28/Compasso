import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Button, Card, Input, Notice } from '../../components/ui'
import { getProfessorProfile } from '../../services/api/professor'
import { getPublicProfile, publishPublicProfile, uploadPublicProfilePhoto } from '../../services/api/public-page'
import type { ApiError } from '../../types/api'
import type { ProfessorProfile } from '../../types/professor'
import type {
  ModalidadeAdministrativa,
  ModalidadeFormato,
  ModalidadePublicacao,
  PublicProfile,
  PublicProfilePublicationRequest,
} from '../../types/public-page'
import { initialsFromName } from './public-page-utils'

interface EditorModality {
  key: string
  id?: string
  nome: string
  formato: ModalidadeFormato
  descricao: string
  valor: string
  duracaoMinutos: string
  publicada: boolean
}

interface EditorState {
  slug: string
  titulo: string
  apresentacao: string
  fotoUrl: string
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
    nome: mod.nome ?? '',
    formato: mod.formato,
    descricao: mod.descricao ?? '',
    valor: mod.valor === null ? '' : String(mod.valor),
    duracaoMinutos: mod.duracaoMinutos === null ? '' : String(mod.duracaoMinutos),
    publicada: mod.publicada,
  }
}

function profileToEditor(profile: PublicProfile): EditorState {
  return {
    slug: profile.slug ?? '',
    titulo: profile.titulo ?? '',
    apresentacao: profile.apresentacao ?? '',
    fotoUrl: profile.fotoUrl ?? '',
    whatsappNumero: profile.whatsappNumero ?? '',
    whatsappMensagem: profile.whatsappMensagem ?? '',
    mostrarValores: profile.mostrarValores,
    emailContato: profile.emailContato ?? '',
    telefoneContato: profile.telefoneContato ?? '',
    instagramUrl: profile.instagramUrl ?? '',
    modalidades: profile.modalidades.map(toEditorModality),
  }
}

function emptyModality(): EditorModality {
  return {
    key: createKey(),
    nome: '',
    formato: 'INDIVIDUAL',
    descricao: '',
    valor: '',
    duracaoMinutos: '',
    publicada: true,
  }
}

interface EditorAvatarProps {
  nome: string
  fotoUrl: string
}

function EditorAvatar({ nome, fotoUrl }: EditorAvatarProps) {
  const [falhou, setFalhou] = useState(false)
  const url = fotoUrl.trim()

  return (
    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface-muted)]">
      {url && !falhou ? (
        <img
          src={url}
          alt={`Prévia da foto de perfil de ${nome}`}
          className="h-full w-full object-cover"
          onError={() => setFalhou(true)}
        />
      ) : (
        <span aria-hidden="true" className="text-2xl font-semibold text-[var(--link)]">
          {initialsFromName(nome)}
        </span>
      )}
    </div>
  )
}

function getErrorMessage(error: unknown) {
  const apiError = error as ApiError
  if (apiError?.problem?.detail) return apiError.problem.detail
  if (apiError?.problem?.title) return apiError.problem.title
  if (error instanceof Error && error.message) return error.message
  return 'Não foi possível concluir a operação.'
}

function toNullableString(value: string) {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function urlHttpValida(value: string) {
  try {
    const parsed = new URL(value.trim())
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

function parseOptionalNumber(value: string): number | null | 'invalid' {
  const trimmed = value.trim()
  if (!trimmed) return null
  const normalized = trimmed.replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return 'invalid'
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed) || parsed < 0) return 'invalid'
  return parsed
}

function parseOptionalInt(value: string): number | null | 'invalid' {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (!/^\d+$/.test(trimmed)) return 'invalid'
  const parsed = Number(trimmed)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 32767) return 'invalid'
  return parsed
}

const RESERVED_PUBLIC_SLUGS = new Set(['perfil', 'indicadores'])
const TIPOS_FOTO_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp'])
const TAMANHO_MAXIMO_FOTO_BYTES = 5 * 1024 * 1024

function validarArquivoFoto(file: File): string | null {
  if (!TIPOS_FOTO_PERMITIDOS.has(file.type)) {
    return 'Escolha uma imagem JPEG, PNG ou WebP.'
  }
  if (file.size === 0) {
    return 'O arquivo selecionado está vazio.'
  }
  if (file.size > TAMANHO_MAXIMO_FOTO_BYTES) {
    return 'A imagem deve ter no máximo 5 MB.'
  }
  return null
}

function validate(state: EditorState) {
  const errors: Record<string, string> = {}
  const slug = state.slug.trim()
  if (!slug) errors.slug = 'Informe o slug.'
  else if (RESERVED_PUBLIC_SLUGS.has(slug)) errors.slug = `O slug "${slug}" é reservado.`
  if (state.whatsappNumero.trim() && !/^\d+$/.test(state.whatsappNumero.trim())) {
    errors.whatsappNumero = 'Use apenas dígitos no número do WhatsApp.'
  }
  const fotoUrl = state.fotoUrl.trim()
  if (fotoUrl.length > 1000) {
    errors.fotoUrl = 'A URL da foto deve ter no máximo 1000 caracteres.'
  } else if (fotoUrl && !urlHttpValida(fotoUrl)) {
    errors.fotoUrl = 'Informe uma URL de imagem http ou https válida.'
  }
  if (state.emailContato.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.emailContato.trim())) {
    errors.emailContato = 'Informe um e-mail válido.'
  }
  state.modalidades.forEach((mod, index) => {
    if (!mod.nome.trim()) errors[`mod-${index}-nome`] = 'Informe o nome da modalidade.'
    if (parseOptionalNumber(mod.valor) === 'invalid') errors[`mod-${index}-valor`] = 'Valor inválido.'
    if (parseOptionalInt(mod.duracaoMinutos) === 'invalid') errors[`mod-${index}-duracao`] = 'Duração inválida.'
  })
  return errors
}

function toPublicationRequest(state: EditorState): PublicProfilePublicationRequest | null {
  const modalidades: ModalidadePublicacao[] = []
  for (const mod of state.modalidades) {
    const valor = parseOptionalNumber(mod.valor)
    const duracaoMinutos = parseOptionalInt(mod.duracaoMinutos)
    if (valor === 'invalid' || duracaoMinutos === 'invalid') return null
    modalidades.push({
      ...(mod.id ? { id: mod.id } : {}),
      nome: mod.nome.trim(),
      formato: mod.formato,
      descricao: toNullableString(mod.descricao),
      valor,
      duracaoMinutos,
      publicada: mod.publicada,
    })
  }
  return {
    slug: state.slug.trim(),
    titulo: toNullableString(state.titulo),
    apresentacao: toNullableString(state.apresentacao),
    fotoUrl: toNullableString(state.fotoUrl),
    whatsappNumero: toNullableString(state.whatsappNumero),
    whatsappMensagem: toNullableString(state.whatsappMensagem),
    mostrarValores: state.mostrarValores,
    emailContato: toNullableString(state.emailContato),
    telefoneContato: toNullableString(state.telefoneContato),
    instagramUrl: toNullableString(state.instagramUrl),
    modalidades,
  }
}

export function PublicEditorPage() {
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [professor, setProfessor] = useState<ProfessorProfile | null>(null)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setLoadError(null)
      try {
        const [profile, prof] = await Promise.all([getPublicProfile(), getProfessorProfile()])
        if (!active) return
        setProfessor(prof)
        setEditor(profileToEditor(profile))
      } catch (err) {
        if (!active) return
        const apiError = err as ApiError
        if (apiError?.status === 401) setLoadError('Sua sessão expirou. Faça login novamente.')
        else setLoadError(getErrorMessage(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [])

  const previewModalidades = useMemo(() => {
    if (!editor) return []
    return editor.modalidades.filter((m) => m.publicada).map((m) => ({
      ...m,
      valor: parseOptionalNumber(m.valor),
      duracaoMinutos: parseOptionalInt(m.duracaoMinutos),
    }))
  }, [editor])

  function updateField<K extends keyof EditorState>(field: K, value: EditorState[K]) {
    setEditor((current) => (current ? { ...current, [field]: value } : current))
  }

  function updateModality(key: string, patch: Partial<EditorModality>) {
    setEditor((current) => current ? {
      ...current,
      modalidades: current.modalidades.map((m) => (m.key === key ? { ...m, ...patch } : m)),
    } : current)
  }

  function removeModality(key: string) {
    setEditor((current) => current ? { ...current, modalidades: current.modalidades.filter((m) => m.key !== key) } : current)
  }

  function clearFotoFieldError() {
    setFieldErrors((current) => {
      if (!current.fotoUrl) return current
      const next = { ...current }
      delete next.fotoUrl
      return next
    })
  }

  function handlePhotoSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    // Permite selecionar o mesmo arquivo novamente depois de um erro.
    event.target.value = ''
    setUploadSuccess(false)
    if (!file) return
    const validationError = validarArquivoFoto(file)
    if (validationError) {
      setPendingPhoto(null)
      setUploadError(validationError)
      return
    }
    setPendingPhoto(file)
    setUploadError(null)
  }

  async function handlePhotoUpload() {
    if (!pendingPhoto || uploading) return
    setUploading(true)
    setUploadError(null)
    setUploadSuccess(false)
    try {
      // TODO(storage): este é o ponto exato da integração real. Quando o bucket
      // estiver configurado, este endpoint deverá receber o arquivo (ou devolver
      // uma URL assinada) e retornar a URL pública gravada em fotoUrl.
      const response = await uploadPublicProfilePhoto(pendingPhoto)
      const url = response.fotoUrl?.trim() ?? ''
      if (!url || !urlHttpValida(url)) {
        throw new Error('O serviço de fotos retornou um endereço inválido. Tente novamente.')
      }
      updateField('fotoUrl', url)
      clearFotoFieldError()
      setPendingPhoto(null)
      setUploadSuccess(true)
    } catch (err) {
      setUploadError(getErrorMessage(err))
    } finally {
      setUploading(false)
    }
  }

  function handleRemovePhoto() {
    updateField('fotoUrl', '')
    setPendingPhoto(null)
    setUploadError(null)
    setUploadSuccess(false)
    clearFotoFieldError()
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor || uploading) return
    setSaveError(null)
    setSaveSuccess(false)
    const errors = validate(editor)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setSaveError('Revise os campos destacados antes de publicar.')
      return
    }
    const payload = toPublicationRequest(editor)
    if (!payload) {
      setSaveError('Revise os valores das modalidades antes de publicar.')
      return
    }

    setSaving(true)
    try {
      const updated = await publishPublicProfile(payload)
      setEditor(profileToEditor(updated))
      setPreview(false)
      setSaveSuccess(true)
    } catch (err) {
      const apiError = err as ApiError
      const mapped: Record<string, string> = {}
      for (const issue of apiError.problem?.errors ?? []) {
        if (issue.field) mapped[issue.field] = issue.message
      }
      if (Object.keys(mapped).length > 0) setFieldErrors(mapped)
      setSaveError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Card title="Página pública"><p className="text-sm text-[var(--muted)]" role="status">Carregando configuração...</p></Card>
  if (loadError || !editor) return <Card title="Página pública"><Notice variant="error" title="Não foi possível carregar">{loadError}</Notice></Card>

  return (
    <div className="space-y-4">
      <Card title="Página pública" description="Edite, pré-visualize e publique sua página. A prévia é local e não altera o conteúdo publicado até você confirmar a publicação.">
        <form className="space-y-6" onSubmit={handlePublish} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Slug público" value={editor.slug} onChange={(e) => updateField('slug', e.target.value)} error={fieldErrors.slug} required maxLength={120} helpText="Usado em /p/:slug. Os valores 'perfil' e 'indicadores' são reservados." />
            <Input label="Título" value={editor.titulo} onChange={(e) => updateField('titulo', e.target.value)} maxLength={150} />
          </div>
          <label className="block">
            <span className="field-label">Apresentação</span>
            <textarea className="input min-h-28" value={editor.apresentacao} onChange={(e) => updateField('apresentacao', e.target.value)} />
          </label>

          {/* TODO(storage): hoje a foto é publicada por URL externa. Quando as credenciais
              do bucket estiverem disponíveis, o upload real será conectado em handlePhotoUpload,
              validando tipo e tamanho e gravando em fotoUrl a URL retornada pelo storage.
              O contrato de publicação e o fallback de iniciais permanecem os mesmos. */}
          <div className="rounded-xl border border-[var(--border)] p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <EditorAvatar
                key={editor.fotoUrl.trim() || 'iniciais'}
                nome={professor?.nome ?? (editor.titulo || 'Professor')}
                fotoUrl={editor.fotoUrl}
              />
              <div className="min-w-0 flex-1 space-y-2">
                <Input
                  label="Foto de perfil (URL)"
                  value={editor.fotoUrl}
                  onChange={(e) => updateField('fotoUrl', e.target.value)}
                  error={fieldErrors.fotoUrl}
                  maxLength={1000}
                  placeholder="https://exemplo.com/sua-foto.jpg"
                  helpText="Cole o endereço público de uma imagem (http:// ou https://) ou envie um arquivo JPEG, PNG ou WebP de até 5 MB. Sem foto, a página mostra as iniciais do seu nome."
                  disabled={uploading || saving}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label="Selecionar imagem de perfil"
                  onChange={handlePhotoSelected}
                  disabled={uploading || saving}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || saving}
                  >
                    Escolher imagem
                  </Button>
                  {pendingPhoto ? (
                    <Button
                      type="button"
                      loading={uploading}
                      onClick={() => void handlePhotoUpload()}
                      disabled={saving}
                    >
                      {uploadError ? 'Tentar novamente' : 'Enviar foto'}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleRemovePhoto}
                    disabled={(!editor.fotoUrl.trim() && !pendingPhoto) || uploading || saving}
                  >
                    Remover foto
                  </Button>
                </div>
                {pendingPhoto ? (
                  <p className="text-xs text-[var(--muted)]">Arquivo selecionado: {pendingPhoto.name}</p>
                ) : null}
                {uploading ? <p className="text-sm text-[var(--muted)]" role="status">Enviando foto...</p> : null}
                {uploadError ? (
                  <Notice variant="error" title="Não foi possível enviar a foto" live="polite">
                    {uploadError}
                  </Notice>
                ) : null}
                {uploadSuccess ? (
                  <Notice variant="success" live="polite">
                    Foto enviada. Clique em Publicar para atualizar a página.
                  </Notice>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="E-mail de contato público" type="email" value={editor.emailContato} onChange={(e) => updateField('emailContato', e.target.value)} error={fieldErrors.emailContato} maxLength={254} />
            <Input label="Telefone de contato público" value={editor.telefoneContato} onChange={(e) => updateField('telefoneContato', e.target.value)} maxLength={30} />
            <Input label="Instagram URL" value={editor.instagramUrl} onChange={(e) => updateField('instagramUrl', e.target.value)} maxLength={500} />
            <Input label="WhatsApp (somente dígitos)" value={editor.whatsappNumero} onChange={(e) => updateField('whatsappNumero', e.target.value)} error={fieldErrors.whatsappNumero} maxLength={20} />
          </div>
          <Input label="Mensagem padrão do WhatsApp" value={editor.whatsappMensagem} onChange={(e) => updateField('whatsappMensagem', e.target.value)} maxLength={500} />

          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={editor.mostrarValores} onChange={(e) => updateField('mostrarValores', e.target.checked)} />
            <span>Mostrar valores na página pública. Quando desligado, os preços persistidos não são apagados, mas a página pública retorna valor nulo.</span>
          </label>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">Modalidades</h3>
              <Button type="button" variant="secondary" onClick={() => updateField('modalidades', [...editor.modalidades, emptyModality()])}>Adicionar modalidade</Button>
            </div>
            {editor.modalidades.length === 0 ? <Notice variant="info">Nenhuma modalidade cadastrada. Você pode publicar sem modalidades.</Notice> : null}
            {editor.modalidades.map((mod, index) => (
              <div key={mod.key} className="rounded-xl border border-[var(--border)] p-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label={`Nome da modalidade ${index + 1}`} value={mod.nome} onChange={(e) => updateModality(mod.key, { nome: e.target.value })} error={fieldErrors[`mod-${index}-nome`]} maxLength={100} required />
                  <label className="block">
                    <span className="field-label">Formato</span>
                    <select className="input" value={mod.formato} onChange={(e) => updateModality(mod.key, { formato: e.target.value as ModalidadeFormato })}>
                      <option value="INDIVIDUAL">Individual</option>
                      <option value="GRUPO">Grupo</option>
                      <option value="PERSONALIZADO">Personalizado</option>
                    </select>
                  </label>
                </div>
                <label className="block">
                  <span className="field-label">Descrição</span>
                  <textarea className="input min-h-20" value={mod.descricao} onChange={(e) => updateModality(mod.key, { descricao: e.target.value })} />
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input label="Valor (R$)" value={mod.valor} onChange={(e) => updateModality(mod.key, { valor: e.target.value })} error={fieldErrors[`mod-${index}-valor`]} inputMode="decimal" />
                  <Input label="Duração (min)" value={mod.duracaoMinutos} onChange={(e) => updateModality(mod.key, { duracaoMinutos: e.target.value })} error={fieldErrors[`mod-${index}-duracao`]} inputMode="numeric" />
                  <label className="flex items-center gap-2 text-sm pt-7">
                    <input type="checkbox" checked={mod.publicada} onChange={(e) => updateModality(mod.key, { publicada: e.target.checked })} />
                    Publicada
                  </label>
                </div>
                <div className="flex justify-end">
                  <Button type="button" variant="ghost" onClick={() => removeModality(mod.key)}>Remover do snapshot</Button>
                </div>
                <p className="text-xs text-[var(--muted)]">Remover do snapshot despublica a modalidade existente (sem exclusão física), conforme contrato.</p>
              </div>
            ))}
          </div>

          {saveError ? <Notice variant="error" title="Não foi possível publicar">{saveError}</Notice> : null}
          {saveSuccess ? <Notice variant="success">Página pública publicada com sucesso.</Notice> : null}

          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="secondary" onClick={() => setPreview((v) => !v)}>{preview ? 'Ocultar prévia' : 'Pré-visualizar'}</Button>
            <Button type="submit" loading={saving} disabled={uploading}>Publicar</Button>
          </div>
        </form>
      </Card>

      {preview ? (
        <Card title="Prévia local" description="Esta prévia não foi persistida. Rejeitar/fechar não altera a página publicada.">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <EditorAvatar
                key={editor.fotoUrl.trim() || 'iniciais'}
                nome={professor?.nome ?? (editor.titulo || 'Professor')}
                fotoUrl={editor.fotoUrl}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Página pública</p>
                <h2 className="text-2xl font-semibold">{editor.titulo || professor?.nome || 'Professor'}</h2>
                <p className="text-sm text-[var(--muted)]">{professor?.razaoSocial} {professor?.cnpj ? `• CNPJ ${professor.cnpj}` : ''}</p>
              </div>
            </div>
            {editor.apresentacao ? <p className="whitespace-pre-wrap">{editor.apresentacao}</p> : <Notice variant="info">Sem apresentação.</Notice>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Notice variant="info" title="Contatos"><div className="text-sm space-y-1"><p>E-mail: {editor.emailContato || 'Não informado'}</p><p>Telefone: {editor.telefoneContato || 'Não informado'}</p><p>Instagram: {editor.instagramUrl || 'Não informado'}</p></div></Notice>
              <Notice variant={editor.whatsappNumero ? 'success' : 'warning'} title="WhatsApp">
                {editor.whatsappNumero ? <p className="text-sm">CTA disponível para {editor.whatsappNumero}. Mensagem: {editor.whatsappMensagem || '(sem mensagem padrão)'}</p> : <p className="text-sm">Configure o número do WhatsApp para habilitar o CTA.</p>}
              </Notice>
            </div>
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Modalidades publicadas</h3>
              {previewModalidades.length === 0 ? <Notice variant="info">Nenhuma modalidade publicada na prévia.</Notice> : (
                <div className="grid gap-3 md:grid-cols-2">
                  {previewModalidades.map((mod) => (
                    <div key={mod.key} className="rounded-xl border border-[var(--border)] p-4">
                      <p className="font-semibold">{mod.nome || 'Sem nome'}</p>
                      <p className="text-sm text-[var(--muted)]">{mod.formato}{mod.duracaoMinutos !== 'invalid' && mod.duracaoMinutos ? ` • ${mod.duracaoMinutos} min` : ''}</p>
                      {mod.descricao ? <p className="mt-2 text-sm whitespace-pre-wrap">{mod.descricao}</p> : null}
                      <p className="mt-2 text-sm font-medium">
                        {!editor.mostrarValores ? 'Valor não informado publicamente' : mod.valor === 'invalid' ? 'Valor inválido' : mod.valor === null ? 'Valor não informado' : `R$ ${Number(mod.valor).toFixed(2)}`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="ghost" onClick={() => setPreview(false)}>Fechar prévia</Button>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  )
}
