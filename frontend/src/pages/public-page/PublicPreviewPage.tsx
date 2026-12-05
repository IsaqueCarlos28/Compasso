import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Notice } from '../../components/ui'
import { useSession } from '../../app/providers/sessionContext'
import { clearPublicPageDraft, loadPublicPageDraft, savePublicPageDraft, type PublicPageDraftData } from './publicPageDraft'
import { publishPublicProfile } from '../../services/api/public-page'
import { getProfessorProfile } from '../../services/api/professor'
import type { ApiError } from '../../types/api'
import type { ProfessorProfile } from '../../types/professor'
import type { PublicProfilePublicationRequest } from '../../types/public-page'

function buildWhatsAppUrl(numero: string | null, mensagem: string | null) {
  const digits = (numero ?? '').replace(/\D/g, '')
  if (!digits) return null
  const text = mensagem?.trim()
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${digits}${query}`
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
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
    modalidades: draft.editor.modalidades.map((m) => ({
      id: m.id,
      nome: m.nome.trim(),
      formato: m.formato,
      descricao: m.descricao.trim() || null,
      valor: normalizeMoney(m.valor) === 'invalid' ? null : (normalizeMoney(m.valor) as number | null),
      duracaoMinutos: normalizeDuration(m.duracaoMinutos) === 'invalid' ? null : (normalizeDuration(m.duracaoMinutos) as number | null),
      publicada: m.publicada,
    })),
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
      try {
        const p = await getProfessorProfile()
        if (active) setProfessor(p)
      } catch {
        // preview can still render draft without professor details
      }
    }
    void load()
    return () => { active = false }
  }, [])

  const previewModalidades = useMemo(() => {
    if (!draft) return []
    return draft.editor.modalidades
      .filter((m) => m.publicada)
      .map((m) => ({ ...m, valorParsed: normalizeMoney(m.valor), duracaoParsed: normalizeDuration(m.duracaoMinutos) }))
  }, [draft])

  async function handlePublish() {
    if (!draft || !ownerId) return
    setError(null)
    setFieldErrors({})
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
    } finally {
      setPublishing(false)
    }
  }

  function handleDiscard() {
    if (!ownerId) return
    const ok = window.confirm('Descartar rascunho? A versão pública atual será mantida e esta ação não pode ser desfeita.')
    if (!ok) return
    clearPublicPageDraft(ownerId)
    navigate('/app/pagina-publica', { replace: true, state: { discarded: true } })
  }

  function handleBackToEdit() {
    if (draft) savePublicPageDraft(draft)
    navigate('/app/pagina-publica')
  }

  if (!ownerId) return <Card title="Prévia"><p className="text-sm text-[var(--muted)]">Carregando sessão...</p></Card>

  if (!draft) {
    return (
      <div className="space-y-4">
        <Card title="Prévia da página pública" description="Nenhum rascunho encontrado.">
          {storageNotice ? <Notice variant="warning" className="mb-4">{storageNotice}</Notice> : null}
          <Notice variant="info" title="Sem rascunho para pré-visualizar">
            Abra o editor da página pública, faça alterações e clique em "Pré-visualizar" para gerar um rascunho local.
          </Notice>
          <div className="mt-4">
            <Link className="link-inline font-bold" to="/app/pagina-publica">Ir para o editor da página pública</Link>
          </div>
        </Card>
      </div>
    )
  }

  const editor = draft.editor
  const whatsappUrl = buildWhatsAppUrl(editor.whatsappNumero || null, editor.whatsappMensagem || null)

  return (
    <div className="space-y-4">
      <Card
        title="Prévia da página pública"
        description="Esta prévia usa o rascunho local. Ela não publica nada automaticamente. Publicar só ocorre ao confirmar."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={handleBackToEdit}>Voltar a editar</Button>
            <Button type="button" variant="ghost" onClick={handleDiscard} disabled={publishing}>Descartar rascunho</Button>
            <Button type="button" onClick={() => void handlePublish()} loading={publishing}>Publicar</Button>
          </div>
        }
      >
        {storageNotice ? <Notice variant="warning" className="mb-3">{storageNotice}</Notice> : null}
        {error ? <Notice variant="error" title="Não foi possível publicar" className="mb-3">{error}{Object.keys(fieldErrors).length > 0 ? <ul className="mt-2 list-disc pl-5">{Object.entries(fieldErrors).map(([k,v]) => <li key={k}>{k}: {v}</li>)}</ul> : null}</Notice> : null}
        <Notice variant="info">Rascunho salvo localmente ({new Date(draft.savedAt).toLocaleString('pt-BR')}). Atualizar/fechar a aba não publica.</Notice>
      </Card>

      <div className="mx-auto max-w-3xl space-y-4">
        <Card>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Página pública</p>
              <h1 className="text-3xl font-semibold">{editor.titulo || professor?.nome || 'Professor'}</h1>
              {(professor?.nome || professor?.razaoSocial) ? (
                <p className="text-sm text-[var(--muted)]">
                  {[professor?.nome, professor?.razaoSocial].filter(Boolean).join(' · ')}
                  {professor?.cnpj ? ` · CNPJ ${professor.cnpj}` : ''}
                </p>
              ) : null}
            </div>

            {editor.apresentacao.trim() ? <p className="whitespace-pre-wrap text-[var(--text)]">{editor.apresentacao}</p> : null}

            {(editor.emailContato.trim() || editor.telefoneContato.trim() || editor.instagramUrl.trim()) ? (
              <div className="rounded-xl border border-[var(--border)] p-4">
                <h2 className="text-base font-semibold mb-2">Contatos</h2>
                <div className="text-sm space-y-1 text-[var(--muted)]">
                  {editor.emailContato.trim() ? <p>E-mail: <a className="link-inline font-bold" href={`mailto:${editor.emailContato.trim()}`}>{editor.emailContato.trim()}</a></p> : null}
                  {editor.telefoneContato.trim() ? <p>Telefone: {editor.telefoneContato.trim()}</p> : null}
                  {editor.instagramUrl.trim() ? <p>Instagram: <a className="link-inline font-bold" href={editor.instagramUrl.trim()} target="_blank" rel="noreferrer">{editor.instagramUrl.trim()}</a></p> : null}
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              <h2 className="text-xl font-semibold">Serviços</h2>
              {previewModalidades.length === 0 ? <Notice variant="info">Nenhum serviço publicado nesta prévia.</Notice> : (
                <div className="grid gap-3 md:grid-cols-2">
                  {previewModalidades.map((mod) => (
                    <div key={mod.key} className="rounded-xl border border-[var(--border)] p-4">
                      <p className="font-semibold text-[var(--text)]">{mod.nome || 'Serviço sem nome'}</p>
                      <p className="text-sm text-[var(--muted)]">
                        {mod.formato === 'INDIVIDUAL' ? 'Particular / Individual' : mod.formato === 'GRUPO' ? 'Grupo' : 'Personalizado'}
                        {mod.duracaoParsed !== 'invalid' && mod.duracaoParsed ? ` · ${mod.duracaoParsed} min` : ''}
                      </p>
                      {mod.descricao.trim() ? <p className="mt-2 text-sm whitespace-pre-wrap text-[var(--muted)]">{mod.descricao}</p> : null}
                      <p className="mt-2 text-sm font-medium text-[var(--text)]">
                        {!editor.mostrarValores ? 'Consulte o valor' : mod.valorParsed === 'invalid' ? 'Valor inválido' : mod.valorParsed === null ? 'Consulte o valor' : formatCurrency(mod.valorParsed)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {whatsappUrl ? (
              <div className="pt-2">
                <a
                  className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand)] px-5 py-3 text-sm font-bold text-white no-underline hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Conversar no WhatsApp (abre em nova aba)"
                >
                  Conversar no WhatsApp
                </a>
                <p className="mt-2 text-xs text-[var(--muted)]">Abre o WhatsApp em nova aba.</p>
              </div>
            ) : null}
          </div>
        </Card>

        <footer className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-[var(--muted)] space-y-2">
          <p>Esta página é informativa e não garante disponibilidade de horários. O agendamento é confirmado pelo professor.</p>
          <p>Esta página registra medições anônimas de visita e de cliques no WhatsApp para ajudar o professor a entender o alcance da página. Nenhum dado pessoal do visitante é exibido publicamente.</p>
          <p className="flex flex-wrap gap-3">
            <Link className="link-inline font-bold" to="/politica-privacidade" target="_blank" rel="noreferrer">Política de Privacidade</Link>
            <Link className="link-inline font-bold" to="/termos" target="_blank" rel="noreferrer">Termos de Uso</Link>
          </p>
        </footer>
      </div>
    </div>
  )
}
