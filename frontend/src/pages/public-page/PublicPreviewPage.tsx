import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Notice } from '../../components/ui'
import { useSession } from '../../app/providers/sessionContext'
import { clearPublicPageDraft, loadPublicPageDraft, savePublicPageDraft, type PublicPageDraftData } from './publicPageDraft'
import { PublicPageRenderer } from './PublicPageRenderer'
import { publishPublicProfile } from '../../services/api/public-page'
import { getProfessorProfile } from '../../services/api/professor'
import type { ApiError } from '../../types/api'
import type { ProfessorProfile } from '../../types/professor'
import type { PublicPage, PublicProfilePublicationRequest } from '../../types/public-page'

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

function toPayload(draft: PublicPageDraftData): PublicProfilePublicationRequest {
  return {
    slug: draft.editor.slug.trim(),
    titulo: draft.editor.titulo.trim() || null,
    apresentacao: draft.editor.apresentacao.trim() || null,
    whatsappNumero: draft.editor.whatsappNumero.trim() || null,
    whatsappMensagem: draft.editor.whatsappMensagem.trim() || null,
    mostrarValores: draft.editor.mostrarValores,
    emailContato: draft.editor.emailContato.trim() || null,
    telefoneContato: draft.editor.telefoneContato.trim() || null,
    instagramUrl: draft.editor.instagramUrl.trim() || null,
    modalidades: draft.editor.modalidades.map((m) => {
      const valor = normalizeMoney(m.valorReferencia)
      const duracao = normalizeDuration(m.duracaoMinutos)
      return {
        id: m.id,
        nome: m.nome.trim(),
        descricao: m.descricao.trim() || null,
        valorReferencia: typeof valor === 'number' ? valor : null,
        formatosPublicos: m.formatosPublicos,
        duracaoMinutos: typeof duracao === 'number' ? duracao : null,
        publicada: m.publicada,
      }
    }),
  }
}

export function PublicPreviewPage() {
  const { user } = useSession()
  const navigate = useNavigate()
  const ownerId = user?.id ?? ''
  const [draft, setDraft] = useState<PublicPageDraftData | null>(null)
  const [storageNotice, setStorageNotice] = useState<string | null>(null)
  const [professor, setProfessor] = useState<ProfessorProfile | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!ownerId) return
    const loaded = loadPublicPageDraft(ownerId)
    setDraft(loaded.draft)
    setStorageNotice(loaded.error)
  }, [ownerId])

  useEffect(() => {
    let active = true
    async function load() {
      try { const p = await getProfessorProfile(); if (active) setProfessor(p) } catch { /* a prévia usa os dados do rascunho quando indisponíveis */ }
    }
    void load()
    return () => { active = false }
  }, [])

  const { previewPage, invalidValues } = useMemo(() => {
    if (!draft) {
      return { previewPage: null as PublicPage | null, invalidValues: false }
    }
    const editor = draft.editor
    let invalido = false
    const modalidades = editor.modalidades
      .filter((m) => m.publicada)
      .map((m) => {
        const valor = normalizeMoney(m.valorReferencia)
        const duracao = normalizeDuration(m.duracaoMinutos)
        if (valor === 'invalid' || duracao === 'invalid') invalido = true
        return {
          id: m.key,
          nome: m.nome.trim() || 'Serviço sem nome',
          descricao: m.descricao.trim() || null,
          valorReferencia: typeof valor === 'number' ? valor : null,
          formatosPublicos: m.formatosPublicos,
          duracaoMinutos: typeof duracao === 'number' ? duracao : null,
          publicada: true as const,
        }
      })
    return {
      previewPage: {
        nome: professor?.nome?.trim() || 'Professor',
        razaoSocial: professor?.razaoSocial?.trim() || '',
        cnpj: professor?.cnpj?.trim() || '',
        titulo: editor.titulo.trim() || null,
        apresentacao: editor.apresentacao.trim() || null,
        modalidades,
        mostrarValores: editor.mostrarValores,
        publicado: true as const,
        emailContato: editor.emailContato.trim() || null,
        telefoneContato: editor.telefoneContato.trim() || null,
        instagramUrl: editor.instagramUrl.trim() || null,
        whatsappNumero: editor.whatsappNumero.trim() || null,
        whatsappMensagem: editor.whatsappMensagem.trim() || null,
      } satisfies PublicPage,
      invalidValues: invalido,
    }
  }, [draft, professor])

  async function handlePublish() {
    if (!draft || !ownerId) return
    setError(null)
    setFieldErrors({})
    if (invalidValues) {
      setError('Corrija os valores ou durações inválidos no editor antes de publicar.')
      return
    }
    setPublishing(true)
    try {
      await publishPublicProfile(toPayload(draft))
      clearPublicPageDraft(ownerId)
      navigate('/app/pagina-publica', { replace: true, state: { published: true } })
    } catch (err) {
      const apiError = err as ApiError
      const detail = apiError?.problem?.detail ?? 'Não foi possível publicar a página.'
      setError(detail)
      const fields = apiError?.problem?.errors
      if (Array.isArray(fields)) {
        const mapped: Record<string, string> = {}
        for (const f of fields) { if (f.field && f.message) mapped[f.field] = f.message }
        setFieldErrors(mapped)
      }
    } finally { setPublishing(false) }
  }

  function handleDiscard() {
    if (!ownerId) return
    const ok = window.confirm('Descartar rascunho? A versão pública atual será mantida e esta ação não pode ser desfeita.')
    if (!ok) return
    clearPublicPageDraft(ownerId)
    navigate('/app/pagina-publica', { replace: true, state: { discarded: true } })
  }
  function handleBackToEdit() { if (draft) savePublicPageDraft(draft); navigate('/app/pagina-publica') }

  if (!ownerId) return <Card title="Prévia"><p className="text-sm text-[var(--muted)]">Carregando sessão...</p></Card>
  if (!draft || !previewPage) {
    return (
      <div className="space-y-4">
        <Card title="Prévia da página pública" description="Nenhum rascunho encontrado.">
          {storageNotice ? <Notice variant="warning" className="mb-4">{storageNotice}</Notice> : null}
          <Notice variant="info" title="Sem rascunho para pré-visualizar">
            Abra o editor da página pública, faça alterações e clique em "Pré-visualizar" para gerar um rascunho local.
          </Notice>
          <div className="mt-4"><Link className="link-inline font-bold" to="/app/pagina-publica">Ir para o editor da página pública</Link></div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card
        title="Prévia da página pública"
        description="Esta prévia usa o rascunho local e a mesma composição da página publicada. Ela não publica nada automaticamente."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={handleBackToEdit}>Voltar a editar</Button>
            <Button type="button" variant="ghost" onClick={handleDiscard} disabled={publishing}>Descartar rascunho</Button>
            <Button type="button" onClick={() => void handlePublish()} loading={publishing}>Publicar</Button>
          </div>
        }
      >
        {storageNotice ? <Notice variant="warning" className="mb-3">{storageNotice}</Notice> : null}
        {invalidValues ? <Notice variant="warning" className="mb-3">Há valores ou durações inválidos no rascunho. Eles aparecem como não informados até serem corrigidos no editor.</Notice> : null}
        {error ? <Notice variant="error" title="Não foi possível publicar" className="mb-3">{error}{Object.keys(fieldErrors).length > 0 ? <ul className="mt-2 list-disc pl-5">{Object.entries(fieldErrors).map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul> : null}</Notice> : null}
        <Notice variant="info">Rascunho salvo localmente ({new Date(draft.savedAt).toLocaleString('pt-BR')}). Atualizar/fechar a aba não publica.</Notice>
      </Card>

      <PublicPageRenderer page={previewPage} preview />
    </div>
  )
}
