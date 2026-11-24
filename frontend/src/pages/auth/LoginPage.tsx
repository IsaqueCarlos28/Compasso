import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../../app/providers/sessionContext'
import { Button, Card, Input, Notice } from '../../components/ui'
import { login } from '../../services/api/auth'
import type { ApiError } from '../../types/api'

interface LoginLocationState {
  reason?: 'auth-required' | 'session-error'
}

function getLoginErrorMessage(error: unknown) {
  const apiError = error as ApiError
  if (apiError?.status === 401) {
    return 'E-mail ou senha inválidos. Verifique os dados e tente novamente.'
  }
  if (apiError?.status === 403) {
    return 'Sua conta ainda não foi verificada. Confirme seu e-mail para acessar.'
  }
  if (apiError?.status === 429) {
    return 'Muitas tentativas. Aguarde alguns instantes antes de tentar novamente.'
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
  const sessionMessage =
    state?.reason === 'session-error'
      ? 'Sua sessão expirou ou não pôde ser validada. Faça login novamente.'
      : state?.reason === 'auth-required'
        ? 'Faça login para continuar.'
        : null

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unverified, setUnverified] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setUnverified(false)
    setSubmitting(true)

    try {
      await login({ email: email.trim(), senha })
      const user = await refresh()
      if (user && !user.termosAceitos) {
        navigate('/app/aceite-legal', { replace: true })
        return
      }
      navigate('/app', { replace: true })
    } catch (err) {
      const apiError = err as ApiError
      if (apiError?.status === 403) setUnverified(true)
      setError(getLoginErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card title="Entrar" description="Acesse sua conta do Compasso.">
      <div className="space-y-4">
        {sessionMessage ? <Notice variant="warning">{sessionMessage}</Notice> : null}

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input
            label="E-mail"
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            maxLength={254}
          />
          <Input
            label="Senha"
            type="password"
            name="senha"
            autoComplete="current-password"
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
            required
          />

          {error ? (
            <Notice variant="error" title="Não foi possível entrar">
              <p>{error}</p>
              {unverified ? (
                <p className="mt-2">
                  <Link className="font-bold underline" to="/verificar-email">
                    Ir para verificação de e-mail
                  </Link>
                </p>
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
