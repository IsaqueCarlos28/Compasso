import { Link } from 'react-router-dom'
import { Notice } from '../../components/ui'
import type { PublicPage } from '../../types/public-page'
import { BackToTopButton } from './BackToTopButton'
import { PublicHeader, type PublicHeaderLink } from './PublicHeader'
import { VLibrasWidget } from './VLibrasWidget'
import {
  FORMATO_DESCRICAO,
  FORMATO_LABEL,
  agruparPorFormato,
  buildWhatsAppUrl,
  formatCnpj,
  formatCurrency,
  formatDuracoes,
  instagramHandle,
  initialsFromName,
  normalizeInstagramUrl,
  telefoneHref,
} from './public-page-utils'

interface PublicPageRendererProps {
  page: PublicPage
  onWhatsAppClick?: () => void
  /**
   * A prévia é renderizada dentro do layout autenticado, que já possui skip
   * link e `main` próprio. O conteúdo visual é o mesmo da página publicada.
   */
  preview?: boolean
}

interface AcaoTopico {
  cor: string
  fundo: string
}

const ACOES_TOPICO: AcaoTopico[] = [
  { cor: '#8a5a12', fundo: '#f6e7c8' },
  { cor: '#2f5d8a', fundo: '#e2ebf7' },
  { cor: '#8f3a2c', fundo: '#f7e3df' },
  { cor: '#1f6b45', fundo: '#e3f0e7' },
]

const ACAO_TOPICO_PADRAO: AcaoTopico = { cor: '#8a5a12', fundo: '#f6e7c8' }

const CORES_VALORES = ['#6b3a1f', '#5a1e1e', '#3f5a45']

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="h-px w-8 bg-[var(--border-strong)]" />
        <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--muted)]">
          {eyebrow}
        </span>
      </div>
      <h2 className="mt-2 text-2xl text-[var(--ink)] sm:text-3xl">{title}</h2>
    </div>
  )
}

function BookIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 5.5v15" />
      <path d="M8 7h8M8 11h6" />
    </svg>
  )
}

function CodeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 8-4 4 4 4" />
      <path d="m15 8 4 4-4 4" />
      <path d="m13 5-2 14" />
    </svg>
  )
}

function MusicIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18V5l10-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="16" cy="16" r="3" />
    </svg>
  )
}

function SparkIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3 1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />
    </svg>
  )
}

const ICONES_FALLBACK = [BookIcon, CodeIcon, SparkIcon]

const ALIASES_ICONE_TOPICO = [
  {
    Icone: CodeIcon,
    tokens: ['js', 'ts', 'html', 'css', 'react', 'next', 'node', 'nodejs', 'api', 'web'],
    termos: ['javascript', 'typescript', 'programacao', 'codigo', 'logica', 'frontend', 'backend', 'desenvolvimento'],
  },
  {
    Icone: MusicIcon,
    tokens: ['som'],
    termos: ['musica', 'violao', 'guitarra', 'canto', 'piano', 'teclado', 'bateria', 'ukulele', 'baixo', 'violino', 'instrumento', 'partitura', 'harmonia', 'percussao', 'cifra'],
  },
  {
    Icone: SparkIcon,
    termos: ['maquiagem', 'beleza', 'estetica', 'skincare', 'cabelo', 'penteado', 'design', 'arte', 'criatividade'],
  },
]

function normalizarNomeIcone(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function resolverIconeTopico(nome: string, index: number) {
  const chave = normalizarNomeIcone(nome)
  if (!chave) return ICONES_FALLBACK[index % ICONES_FALLBACK.length] ?? BookIcon

  const tokens = new Set(chave.split(/[^a-z0-9]+/).filter(Boolean))

  for (const regra of ALIASES_ICONE_TOPICO) {
    if (regra.tokens?.some((token) => tokens.has(token))) return regra.Icone
    if (regra.termos.some((termo) => chave.includes(termo))) return regra.Icone
  }

  return ICONES_FALLBACK[index % ICONES_FALLBACK.length] ?? BookIcon
}

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.19 8.19 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.25 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z" />
    </svg>
  )
}

interface Canal {
  rotulo: string
  valor: string
  href: string
  externo: boolean
}

function montarCanais(page: PublicPage): Canal[] {
  const canais: Canal[] = []
  if (page.instagramUrl) {
    canais.push({
      rotulo: 'Instagram',
      valor: instagramHandle(page.instagramUrl),
      href: normalizeInstagramUrl(page.instagramUrl),
      externo: true,
    })
  }
  if (page.emailContato) {
    canais.push({
      rotulo: 'E-mail',
      valor: page.emailContato,
      href: `mailto:${page.emailContato}`,
      externo: false,
    })
  }
  if (page.telefoneContato) {
    const href = telefoneHref(page.telefoneContato)
    if (href) {
      canais.push({ rotulo: 'Telefone', valor: page.telefoneContato, href, externo: false })
    }
  }
  return canais
}

function ProfileAvatar({ nome }: { nome: string }) {
  return (
    <div className="mx-auto flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface-muted)] md:mx-0 md:h-28 md:w-28">
      <span
        aria-hidden="true"
        className="pp-display text-3xl font-semibold tracking-[0.06em] text-[var(--link)]"
      >
        {initialsFromName(nome)}
      </span>
    </div>
  )
}

export function PublicPageRenderer({ page, onWhatsAppClick, preview = false }: PublicPageRendererProps) {
  const nome = page.nome.trim()
  const titulo = page.titulo?.trim() || nome
  const apresentacao = page.apresentacao?.trim() ?? ''
  const razaoSocial = page.razaoSocial?.trim() ?? ''
  const mostrarRazaoSocial = Boolean(razaoSocial) && razaoSocial.toLowerCase() !== nome.toLowerCase()
  const whatsappUrl = buildWhatsAppUrl(page.whatsappNumero, page.whatsappMensagem)
  const modalidades = page.modalidades ?? []
  const formatos = agruparPorFormato(modalidades)
  const canais = montarCanais(page)
  const linksHeader: PublicHeaderLink[] = [
    { id: 'sobre', label: 'Sobre' },
    { id: 'modalidades', label: 'Modalidades' },
    ...(modalidades.length > 0 ? [{ id: 'valores', label: 'Valores' }] : []),
    ...(canais.length > 0 ? [{ id: 'contato', label: 'Contato' }] : []),
  ]
  const formatoPrincipal = formatos[0]
  const destaque = formatoPrincipal
    ? [
        FORMATO_LABEL[formatoPrincipal.formato],
        formatoPrincipal.duracoes.length > 0
          ? formatDuracoes(formatoPrincipal.duracoes, true)
          : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : null
  const mainId = preview ? 'previa-conteudo' : 'conteudo-principal'
  const shellClass = preview
    ? 'public-page overflow-hidden rounded-2xl border border-[var(--border)]'
    : 'public-page min-h-screen'

  return (
    <div className={shellClass}>
      {!preview ? (
        <a
          href={`#${mainId}`}
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-[var(--ink)]"
        >
          Pular para o conteúdo
        </a>
      ) : null}

      <PublicHeader links={linksHeader} />

      <main id={mainId} tabIndex={-1} className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
        <section id="sobre" className="pp-hero py-2 sm:py-4">
          <div className="grid items-center gap-6 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-8">
            <ProfileAvatar nome={nome} />

            <div className="min-w-0 text-center md:text-left">
              <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-[var(--muted)]">
                {nome}
              </p>
              <h1 className="mt-2 text-4xl leading-tight text-[var(--ink)] sm:text-5xl">
                {titulo}
              </h1>
              {apresentacao ? (
                <p className="mx-auto mt-3 max-w-2xl whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--text)] sm:text-base md:mx-0">
                  {apresentacao}
                </p>
              ) : null}
              {destaque ? <span className="badge badge-neutral mt-4">{destaque}</span> : null}
            </div>

            <div className="flex w-full justify-center md:w-auto md:justify-end">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onWhatsAppClick}
                  className="pp-cta inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--pp-green)] px-5 py-3 text-sm font-bold text-white transition hover:brightness-95 md:w-auto"
                >
                  <WhatsAppIcon />
                  Falar no WhatsApp
                </a>
              ) : canais.length > 0 ? (
                <a
                  href="#contato"
                  className="pp-hero-secondary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-3 text-sm font-bold transition hover:border-[var(--link)] md:w-auto"
                >
                  Ver canais de contato
                </a>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-dashed border-[var(--border)] px-5 py-3 text-sm font-semibold text-[var(--muted)] md:w-auto"
                >
                  Contato não informado
                </span>
              )}
            </div>
          </div>
        </section>

        {modalidades.length > 0 ? (
          <section className="mt-14">
            <SectionHeading eyebrow="O que você vai aprender" title="Conteúdos" />
            <div className="grid gap-4 sm:grid-cols-2">
              {modalidades.map((modalidade, index) => {
                const acao = ACOES_TOPICO[index % ACOES_TOPICO.length] ?? ACAO_TOPICO_PADRAO
                const Icone = resolverIconeTopico(modalidade.nome, index) ?? BookIcon
                return (
                  <article
                    key={modalidade.id}
                    className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-1.5"
                      style={{ backgroundColor: acao.cor }}
                    />
                    <span
                      className="mt-2 flex h-14 w-14 items-center justify-center rounded-full"
                      style={{ backgroundColor: acao.fundo, color: acao.cor }}
                    >
                      <Icone />
                    </span>
                    <h3 className="mt-4 text-sm font-bold uppercase tracking-[0.08em] text-[var(--ink)]">
                      {modalidade.nome}
                    </h3>
                    {modalidade.descricao ? (
                      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                        {modalidade.descricao}
                      </p>
                    ) : null}
                  </article>
                )
              })}
            </div>
          </section>
        ) : null}

        <section id="modalidades" className="mt-14">
          <SectionHeading eyebrow="Como funcionam as aulas" title="Modalidades" />
          {formatos.length === 0 ? (
            <Notice variant="info">Nenhuma modalidade publicada no momento.</Notice>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {formatos.map(({ formato, duracoes }) => (
                <article
                  key={formato}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]"
                >
                  <h3 className="text-xl text-[var(--ink)]">{FORMATO_LABEL[formato]}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                    {FORMATO_DESCRICAO[formato]}
                  </p>
                  {duracoes.length > 0 ? (
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
                      <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
                        Duração
                      </span>
                      <span className="text-sm font-bold text-[var(--ink)]">
                        {formatDuracoes(duracoes)}
                      </span>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>

        {modalidades.length > 0 ? (
          <section id="valores" className="mt-14">
            <SectionHeading eyebrow="Tabela transparente" title="Valores" />
            {!page.mostrarValores ? (
              <Notice variant="info">
                Os valores não são divulgados publicamente. Fale com o professor para saber mais.
              </Notice>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {modalidades.map((modalidade, index) => (
                  <article
                    key={modalidade.id}
                    className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]"
                  >
                    <div
                      aria-hidden="true"
                      className="relative h-24"
                      style={{ backgroundColor: CORES_VALORES[index % CORES_VALORES.length] ?? '#6b3a1f' }}
                    />
                    <div className="p-6">
                      <h3 className="text-xl text-[var(--ink)]">{modalidade.nome}</h3>
                      {modalidade.descricao ? (
                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                          {modalidade.descricao}
                        </p>
                      ) : null}
                      <div className="mt-5 flex items-end justify-between gap-4 border-t border-[var(--border)] pt-4">
                        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
                          {modalidade.duracaoMinutos
                            ? formatDuracoes([modalidade.duracaoMinutos])
                            : 'Duração não informada'}
                        </span>
                        <span className="pp-display text-2xl font-semibold text-[var(--ink)]">
                          {modalidade.valorReferencia === null ? 'Sob consulta' : formatCurrency(modalidade.valorReferencia)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {whatsappUrl ? (
          <section className="mt-14 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-6 py-7 sm:px-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl text-[var(--ink)]">Pronto para começar suas aulas?</h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
                  Tire dúvidas sobre horários, disponibilidade e formatos diretamente no WhatsApp.
                </p>
              </div>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onWhatsAppClick}
                className="pp-cta inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--pp-green)] px-5 py-3 text-sm font-bold text-white transition hover:brightness-95"
              >
                <WhatsAppIcon />
                Falar pelo WhatsApp
              </a>
            </div>
          </section>
        ) : (
          <p className="mt-14 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-5 py-4 text-sm leading-relaxed text-[var(--muted)]">
            O contato por WhatsApp não está disponível no momento.
            {canais.length > 0 ? ' Use um dos canais abaixo para falar com o professor.' : null}
          </p>
        )}

        {canais.length > 0 ? (
          <section id="contato" className="mt-14">
            <SectionHeading eyebrow="Redes e contato" title="Outros canais" />
            <div className="grid gap-4 sm:grid-cols-2">
              {canais.map((canal) => (
                <a
                  key={canal.rotulo}
                  href={canal.href}
                  {...(canal.externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="pp-canal group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] transition hover:border-[var(--border-strong)]"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
                    {canal.rotulo}
                  </p>
                  <p className="mt-2 break-all text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--link)]">
                    {canal.valor}
                  </p>
                </a>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <footer className="pp-footer mt-16 bg-[var(--pp-footer)] text-[var(--pp-footer-text)]">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold">
              Prof. {nome}
              {mostrarRazaoSocial ? (
                <span className="font-normal opacity-80"> · {razaoSocial}</span>
              ) : null}
              {page.cnpj ? (
                <span className="font-normal opacity-80"> · CNPJ {formatCnpj(page.cnpj)}</span>
              ) : null}
            </p>
            <nav aria-label="Documentos legais" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <Link className="underline-offset-4 hover:underline" to="/politica-privacidade">
                Política de Privacidade
              </Link>
              <Link className="underline-offset-4 hover:underline" to="/termos">
                Termos de Uso
              </Link>
            </nav>
          </div>
          <div className="mt-6 flex flex-col gap-2 border-t border-white/15 pt-4 text-xs opacity-80 sm:flex-row sm:items-center sm:justify-between">
            <p>Medimos visitas e cliques de forma anônima, sem cookies nem IP.</p>
            <p>Página criada com o Compasso</p>
          </div>
        </div>
      </footer>

      <VLibrasWidget />
      <BackToTopButton />
    </div>
  )
}
