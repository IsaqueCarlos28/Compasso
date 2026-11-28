import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../../app/providers/sessionContext'
import { Button, Card, Input, Notice } from '../../components/ui'
import { login } from '../../services/api/auth'
import { getRateLimitMessage } from '../../services/api/errors'
import type { ApiError } from '../../types/api'

interface LoginLocationState {
  from?: unknown
  reason?: 'auth-required' | 'session-error'
}

interface SafeRedirectLocation {
  pathname: string
  search: string
  hash: string
}

function getSafeRedirectLocation(from: unknown): SafeRedirectLocation | null {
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

  return { pathname, search, hash }
}

function toRedirectPath(location: SafeRedirectLocation) {
  return `${location.pathname}${location.search}${location.hash}`
}

function getLoginErrorMessage(error: unknown) {
  const apiError = error as ApiError
  const code = apiError?.problem?.code
  if (apiError?.status === 401) {
    return 'E-mail ou senha inválidos. Verifique os dados e tente novamente.'
  }
  if (apiError?.status === 403) {
    if (code === 'EMAIL_NOT_VERIFIED') {
      return 'Sua conta ainda não foi verificada. Confirme seu e-mail para acessar.'
    }
    if (code === 'ACCOUNT_DISABLED') {
      return 'Esta conta não está disponível para acesso.'
    }
    return apiError.problem?.detail ?? 'Você não tem permissão para acessar esta conta.'
  }
  if (apiError?.status === 429) {
    return getRateLimitMessage(apiError, 'Muitas tentativas. Aguarde antes de tentar novamente.')
  }
  return (
    apiError?.problem?.detail ??
    apiError?.problem?.title ??
    'Não foi possível entrar. Tente novamente.'
  )
}

export function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { refresh } = useSession()
  const state = location.state as LoginLocationState | null
  const safeRedirect = getSafeRedirectLocation(state?.from)
  const redirectPath = safeRedirect ? toRedirectPath(safeRedirect) : '/app'
  const sessionMessage =
    state?.reason === 'session-error'
      ? 'Sua sessão expirou ou não pôde ser validada. Faça login novamente.'
      : state?.reason === 'auth-required'
        ? 'Faça login para continuar.'
        : null

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; senha?: string }>({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unverified, setUnverified] = useState(false)
  const [verificationFailed, setVerificationFailed] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setUnverified(false)

    const nextFieldErrors: { email?: string; senha?: string } = {}
    if (!email.trim()) nextFieldErrors.email = 'Informe o e-mail.'
    if (!senha) nextFieldErrors.senha = 'Informe a senha.'
    setFieldErrors(nextFieldErrors)
    if (Object.keys(nextFieldErrors).length > 0) return

    setSubmitting(true)
    setVerificationFailed(false)
    setError(null)

    try {
      await login({ email: email.trim(), senha })
      const user = await refresh()
      if (!user) {
        setVerificationFailed(true)
        setError(
          'Sua autenticação foi aceita, mas a sessão está indisponível ou não pôde ser confirmada. Tente novamente.',
        )
        return
      }
      if (!user.termosAceitos) {
        navigate('/app/aceite-legal', {
          replace: true,
          state: safeRedirect ? { from: safeRedirect } : undefined,
        })
        return
      }
      navigate(redirectPath, { replace: true })
    } catch (err) {
      const apiError = err as ApiError
      setUnverified(apiError?.status === 403 && apiError.problem?.code === 'EMAIL_NOT_VERIFIED')
      setError(getLoginErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRetryVerification() {
    setSubmitting(true)
    setError(null)
    try {
      const user = await refresh()
      if (!user) {
        setVerificationFailed(true)
        setError(
          'Sua autenticação foi aceita, mas a sessão está indisponível ou não pôde ser confirmada. Tente novamente.',
        )
        return
      }
      setVerificationFailed(false)
      if (!user.termosAceitos) {
        navigate('/app/aceite-legal', {
          replace: true,
          state: safeRedirect ? { from: safeRedirect } : undefined,
        })
        return
      }
      navigate(redirectPath, { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card title="Entrar" titleAs="h1" description="Acesse sua conta do Compasso.">
      <div className="space-y-4">
        {sessionMessage ? <Notice variant="warning">{sessionMessage}</Notice> : null}

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input
            label="E-mail"
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (fieldErrors.email) setFieldErrors((current) => ({ ...current, email: undefined }))
            }}
            error={fieldErrors.email}
            required
            maxLength={254}
          />
          <Input
            label="Senha"
            type="password"
            name="senha"
            autoComplete="current-password"
            value={senha}
            onChange={(event) => {
              setSenha(event.target.value)
              if (fieldErrors.senha) setFieldErrors((current) => ({ ...current, senha: undefined }))
            }}
            error={fieldErrors.senha}
            required
          />

          {error ? (
            <Notice variant="error" title={verificationFailed ? 'Verificação de sessão' : 'Não foi possível entrar'}>
              <p>{error}</p>
              {unverified ? (
                <p className="mt-2">
                  <Link className="font-bold underline" to="/verificar-email">
                    Ir para verificação de e-mail
                  </Link>
                </p>
              ) : null}
              {verificationFailed ? (
                <div className="mt-2">
                  <Button variant="secondary" loading={submitting} onClick={() => void handleRetryVerification()}>
                    Tentar novamente
                  </Button>
                </div>
              ) : null}
            </Notice>
          ) : null}

          <Button type="submit" className="w-full" loading={submitting}>
            Entrar
          </Button>
        </form>

        <div className="space-y-2 text-sm">
          <p>
            <Link className="font-bold text-[var(--link)] underline" to="/recuperar-senha">
              Esqueci minha senha
            </Link>
          </p>
          <p className="text-[var(--muted)]">
            Não tem conta?{' '}
            <Link className="font-bold text-[var(--link)] underline" to="/cadastro">
              Criar conta
            </Link>
          </p>
        </div>
      </div>
    </Card>
  )
}
