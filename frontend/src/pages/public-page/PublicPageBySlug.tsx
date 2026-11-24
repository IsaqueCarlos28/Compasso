import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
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
        void registerPublicEvent(slug, 'VISITA').catch(() => undefined)
      } catch (err) {
        if (!active) return
        const apiError = err as ApiError
        if (apiError?.status === 404) setError('Esta página pública não está disponível.')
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
    return <Card title="Página pública"><p role="status" className="text-sm text-[var(--muted)]">Carregando página pública...</p></Card>
  }

  if (error || !page) {
    return <Card title="Página pública"><Notice variant="warning" title="Página indisponível">{error ?? 'Página não encontrada.'}</Notice></Card>
  }

  return (
    <div className="space-y-4">
      <Card title={page.titulo || page.nome} description={`${page.razaoSocial} • CNPJ ${page.cnpj}`}>
        <div className="space-y-4">
          {page.apresentacao ? <p className="whitespace-pre-wrap text-sm sm:text-base">{page.apresentacao}</p> : <Notice variant="info">O professor ainda não adicionou uma apresentação.</Notice>}

          <div className="flex flex-wrap gap-3">
            {whatsappUrl ? (
              <a
                className="btn btn-primary"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { if (slug) void registerPublicEvent(slug, 'CLIQUE_WHATSAPP').catch(() => undefined) }}
              >
                Conversar no WhatsApp
              </a>
            ) : (
              <Notice variant="warning">Contato por WhatsApp indisponível no momento.</Notice>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <div className="rounded-xl border border-[var(--border)] p-3"><p className="font-semibold">E-mail</p><p className="text-[var(--muted)] break-words">{page.emailContato ?? 'Não informado'}</p></div>
            <div className="rounded-xl border border-[var(--border)] p-3"><p className="font-semibold">Telefone</p><p className="text-[var(--muted)]">{page.telefoneContato ?? 'Não informado'}</p></div>
            <div className="rounded-xl border border-[var(--border)] p-3"><p className="font-semibold">Instagram</p>{page.instagramUrl ? <a className="text-[var(--link)] underline break-words" href={page.instagramUrl} target="_blank" rel="noopener noreferrer">{page.instagramUrl}</a> : <p className="text-[var(--muted)]">Não informado</p>}</div>
          </div>
        </div>
      </Card>

      <Card title="Modalidades" description="Modalidades publicadas pelo professor.">
        {page.modalidades.length === 0 ? (
          <Notice variant="info">Nenhuma modalidade publicada no momento.</Notice>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {page.modalidades.map((mod) => (
              <article key={mod.id} className="rounded-xl border border-[var(--border)] p-4">
                <h3 className="text-lg font-semibold">{mod.nome}</h3>
                <p className="text-sm text-[var(--muted)]">{mod.formato}{mod.duracaoMinutos ? ` • ${mod.duracaoMinutos} min` : ''}</p>
                {mod.descricao ? <p className="mt-2 text-sm whitespace-pre-wrap">{mod.descricao}</p> : null}
                <p className="mt-3 text-sm font-medium">
                  {!page.mostrarValores || mod.valor === null ? 'Valor não informado publicamente' : formatCurrency(mod.valor)}
                </p>
              </article>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
