import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { requestPasswordRecovery } from '../../services/api/auth'
import { getRateLimitMessage } from '../../services/api/errors'
import type { ApiError } from '../../types/api'

export function PasswordRecoveryPage() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const cleanEmail = email.trim()
    if (!cleanEmail) {
      setError('Informe o e-mail.')
      return
    }

    setSubmitting(true)
    try {
      await requestPasswordRecovery(cleanEmail)
      setSuccess(true)
    } catch (err) {
      const apiError = err as ApiError
      if (apiError?.status === 429) {
        setError(getRateLimitMessage(apiError, 'Muitas tentativas. Aguarde antes de tentar novamente.'))
      } else {
        setError(apiError?.problem?.detail ?? 'Não foi possível solicitar a recuperação. Tente novamente.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card title="Recuperar senha" titleAs="h1" description="Solicite um link para redefinir sua senha.">
      {success ? (
        <div className="space-y-4">
          <Notice variant="success" title="Pedido recebido">
            Se o endereço informado estiver cadastrado, enviaremos instruções para redefinição de
            senha. Verifique também a caixa de spam (lixo eletrônico).
          </Notice>
          <Link className="btn btn-primary" to="/login">
            Voltar para a entrada
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input
            label="E-mail"
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={254}
          />
          {error ? <Notice variant="error">{error}</Notice> : null}
          <Button type="submit" className="w-full" loading={submitting}>
            Enviar instruções
          </Button>
          <p className="text-sm text-[var(--muted)]">
            <Link className="font-bold text-[var(--link)] underline" to="/login">
              Voltar para a entrada
            </Link>
          </p>
        </form>
      )}
    </Card>
  )
}
