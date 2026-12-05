import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Card, Notice } from '../../components/ui'
import { getPublicPage, registerPublicEvent } from '../../services/api/public-page'
import type { ApiError } from '../../types/api'
import type { PublicPage } from '../../types/public-page'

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

function formatDateTime(value: string | null | undefined) {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('pt-BR')
}

function formatLabel(format: string | null | undefined) {
  if (format === 'INDIVIDUAL') return 'Particular / Individual'
  if (format === 'GRUPO') return 'Grupo'
  if (format === 'PERSONALIZADO') return 'Personalizado'
  return null
}

export function PublicPageBySlug() {
  const { slug } = useParams<{ slug: string }>()
  const [page, setPage] = useState<PublicPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!slug) {
        setError('Página não encontrada.')
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)
      try {
        const data = await getPublicPage(slug)
        if (!active) return
        setPage(data)
        void registerPublicEvent(slug, 'VISITA').catch(() => {})
      } catch (err) {
        if (!active) return
        const apiError = err as ApiError
        if (apiError?.status === 404) setError('Página pública não está disponível.')
        else setError(apiError?.problem?.detail ?? 'Não foi possível carregar a página pública.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [slug])

  const whatsappUrl = useMemo(() => buildWhatsAppUrl(page?.whatsappNumero ?? null, page?.whatsappMensagem ?? null), [page])

  if (loading) {
    return <Card title="Página pública"><p className="text-sm text-[var(--muted)]" role="status">Carregando...</p></Card>
  }

  if (error || !page) {
    return <Card title="Página pública"><Notice variant="error" title="Não disponível">{error ?? 'Página não encontrada.'}</Notice></Card>
  }

  const hasContact = !!(page.emailContato || page.telefoneContato || page.instagramUrl)
  const visibleModalidades = (page.modalidades ?? []).filter((m) => m.publicada)

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-1">
      <Card>
        <div className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Página pública</p>
            <h1 className="text-3xl font-semibold text-[var(--text)] break-words">{page.titulo || page.nome}</h1>
            {(page.nome || page.razaoSocial || page.cnpj) ? (
              <p className="text-sm text-[var(--muted)] break-words">
                {[page.nome, page.razaoSocial].filter(Boolean).join(' · ')}
                {page.cnpj ? ` · CNPJ ${page.cnpj}` : ''}
              </p>
            ) : null}
          </div>

          {page.apresentacao?.trim() ? <p className="whitespace-pre-wrap text-[var(--text)]">{page.apresentacao}</p> : null}

          {hasContact ? (
            <section className="rounded-xl border border-[var(--border)] p-4" aria-labelledby="contatos-publicos">
              <h2 id="contatos-publicos" className="text-base font-semibold mb-2">Contatos</h2>
              <div className="space-y-1 text-sm text-[var(--muted)]">
                {page.emailContato ? <p>E-mail: <a className="link-inline font-bold break-all" href={`mailto:${page.emailContato}`}>{page.emailContato}</a></p> : null}
                {page.telefoneContato ? <p>Telefone: <span className="text-[var(--text)]">{page.telefoneContato}</span></p> : null}
                {page.instagramUrl ? <p>Instagram: <a className="link-inline font-bold break-all" href={page.instagramUrl} target="_blank" rel="noreferrer">{page.instagramUrl}</a></p> : null}
              </div>
            </section>
          ) : null}

          <section className="space-y-3" aria-labelledby="servicos-publicos">
            <h2 id="servicos-publicos" className="text-xl font-semibold">Serviços</h2>
            {visibleModalidades.length === 0 ? (
              <Notice variant="info" title="Serviços">Nenhum serviço publicado no momento.</Notice>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {visibleModalidades.map((mod) => {
                  const updated = formatDateTime(mod.valorAtualizadoEm)
                  return (
                    <article key={mod.id} className="rounded-xl border border-[var(--border)] p-4">
                      <p className="font-semibold text-[var(--text)] break-words">{mod.nome}</p>
                      {(formatLabel(mod.formato) || mod.duracaoMinutos) ? (
                        <p className="text-sm text-[var(--muted)]">
                          {[formatLabel(mod.formato), mod.duracaoMinutos ? `${mod.duracaoMinutos} min` : null].filter(Boolean).join(' · ')}
                        </p>
                      ) : null}
                      {mod.descricao?.trim() ? <p className="mt-2 text-sm whitespace-pre-wrap text-[var(--muted)]">{mod.descricao}</p> : null}
                      <div className="mt-3">
                        <p className="text-sm font-medium text-[var(--text)]">
                          {!page.mostrarValores ? 'Consulte o valor' : mod.valor == null ? 'Consulte o valor' : formatCurrency(mod.valor)}
                        </p>
                        {page.mostrarValores && mod.valor != null && updated ? (
                          <p className="mt-1 text-xs text-[var(--muted)]">Valor atualizado em {updated}</p>
                        ) : null}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          {whatsappUrl ? (
            <div className="pt-2">
              <a
                className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand)] px-5 py-3 text-sm font-bold text-white no-underline hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Conversar no WhatsApp (abre em nova aba)"
                onClick={() => { if (slug) void registerPublicEvent(slug, 'CLIQUE_WHATSAPP').catch(() => {}) }}
              >
                Conversar no WhatsApp
              </a>
              <p className="mt-2 text-xs text-[var(--muted)]">Abre o WhatsApp em nova aba.</p>
            </div>
          ) : null}
        </div>
      </Card>

      <footer className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-[var(--muted)] space-y-2" aria-label="Informações legais e de medição">
        <p>Esta página é informativa e não garante disponibilidade de horários. O agendamento é confirmado pelo professor.</p>
        <p>Esta página registra medições anônimas de visita e de cliques no WhatsApp para ajudar o professor a entender o alcance da página. Nenhum dado pessoal do visitante é exibido publicamente.</p>
        <p className="flex flex-wrap gap-x-4 gap-y-2">
          <Link className="link-inline font-bold" to="/politica-privacidade" target="_blank" rel="noreferrer">Política de Privacidade</Link>
          <Link className="link-inline font-bold" to="/termos" target="_blank" rel="noreferrer">Termos de Uso</Link>
        </p>
      </footer>
    </div>
  )
}
