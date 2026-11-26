import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Card, Notice } from '../../components/ui'
import { CURRENT_PRIVACY_POLICY_VERSION, CURRENT_TERMS_VERSION } from '../../content/legal/versions'
import { acceptLegalDocuments } from '../../services/api/legal'
import type { ApiError } from '../../types/api'
import { useSession } from '../../app/providers/sessionContext'

interface LegalAcceptanceLocationState {
  from?: unknown
}

function getSafeRedirectPath(from: unknown): string | null {
  if (!from || typeof from !== 'object') return null
  const candidate = from as { pathname?: unknown; search?: unknown; hash?: unknown }
  if (typeof candidate.pathname !== 'string') return null

  const pathname = candidate.pathname
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return null
  if (pathname.includes('\\')) return null

  const search = typeof candidate.search === 'string' ? candidate.search : ''
  const hash = typeof candidate.hash === 'string' ? candidate.hash : ''
  if (search && !search.startsWith('?')) return null
  if (hash && !hash.startsWith('#')) return null

  return `${pathname}${search}${hash}`
}

function getErrorMessage(error: unknown) {
  const apiError = error as ApiError
  return (
    apiError?.problem?.detail ??
    apiError?.problem?.title ??
    'Não foi possível registrar o aceite. Tente novamente.'
  )
}

export function LegalAcceptancePage() {
  const { user, refresh } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as LegalAcceptanceLocationState | null
  const redirectPath = getSafeRedirectPath(state?.from) ?? '/app'
  const [accepted, setAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (user?.termosAceitos) {
    return <Navigate to={redirectPath} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!accepted || submitting) return

    setSubmitting(true)
    setError(null)
    try {
      await acceptLegalDocuments({
        termosVersao: CURRENT_TERMS_VERSION,
        politicaVersao: CURRENT_PRIVACY_POLICY_VERSION,
      })
      await refresh()
      navigate(redirectPath, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card
      title="Aceite legal"
      description="Para continuar usando o Compasso, revise e aceite os documentos vigentes."
    >
      <div className="space-y-4">
        <Notice variant="info" title="Documentos vigentes">
          Leia os documentos antes de aceitar. Você pode abrir cada documento em uma nova aba.
        </Notice>

        <ul className="space-y-2 text-sm">
          <li>
            <Link className="font-bold text-[var(--link)] underline" to="/termos" target="_blank" rel="noreferrer">
              Termos de Uso (versão {CURRENT_TERMS_VERSION})
            </Link>
          </li>
          <li>
            <Link
              className="font-bold text-[var(--link)] underline"
              to="/politica-privacidade"
              target="_blank"
              rel="noreferrer"
            >
              Política de Privacidade (versão {CURRENT_PRIVACY_POLICY_VERSION})
            </Link>
          </li>
        </ul>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="flex gap-3 text-sm text-[var(--text)]">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            <span>
              Li e aceito os Termos de Uso e a Política de Privacidade vigentes.
            </span>
          </label>

          {error ? (
            <Notice variant="error" title="Não foi possível registrar o aceite">
              {error}
            </Notice>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={!accepted} loading={submitting}>
              Aceitar e continuar
            </Button>
            <Link className="btn btn-ghost" to="/app/conta">
              Não aceito: ver opções da conta
            </Link>
          </div>
        </form>

        <Notice variant="warning" title="Encerramento de conta">
          A opção de recusa com encerramento de conta depende da Fase 2.7 do Backend e da decisão
          normativa aprovada. Até lá, não executamos encerramento automático; você pode acessar a
          página de conta para logout e, quando disponível, exportação/encerramento.
        </Notice>
      </div>
    </Card>
  )
}
