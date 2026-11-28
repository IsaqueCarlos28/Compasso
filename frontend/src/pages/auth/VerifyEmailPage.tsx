import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { resendVerificationEmail, verifyEmail } from '../../services/api/auth'
import type { ApiError } from '../../types/api'

function getVerifyError(error: unknown) {
  const apiError = error as ApiError
  if (apiError?.status === 409) {
    return 'Este link já foi utilizado ou não é mais válido. Solicite um novo e-mail de verificação.'
  }
  if (apiError?.status === 400) {
    return (
      apiError.problem?.detail ??
      'Não foi possível confirmar o e-mail. Verifique o link ou solicite um novo envio.'
    )
  }
  return apiError?.problem?.detail ?? 'Não foi possível confirmar o e-mail. Tente novamente.'
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const tokenFromUrl = searchParams.get('token')?.trim() ?? ''
  const [token, setToken] = useState(tokenFromUrl)
  const [verifying, setVerifying] = useState(Boolean(tokenFromUrl))
  const [verified, setVerified] = useState(false)
  const [verifyError, setVerifyError] = useState<string | null>(null)

  const [resendEmail, setResendEmail] = useState('')
  const [resending, setResending] = useState(false)
  const [resendError, setResendError] = useState<string | null>(null)
  const [resendSuccess, setResendSuccess] = useState(false)
  const autoVerifyAttempted = useRef(false)

  useEffect(() => {
    if (!tokenFromUrl || autoVerifyAttempted.current) return
    autoVerifyAttempted.current = true
    let cancelled = false

    async function run() {
      setVerifying(true)
      setVerifyError(null)
      try {
        await verifyEmail(tokenFromUrl)
        if (!cancelled) setVerified(true)
      } catch (error) {
        if (!cancelled) setVerifyError(getVerifyError(error))
      } finally {
        if (!cancelled) setVerifying(false)
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [tokenFromUrl])

  async function handleManualVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setVerifyError(null)
    setVerified(false)
    const cleanToken = token.trim()
    if (!cleanToken) {
      setVerifyError('Informe o token de verificação.')
      return
    }
    setVerifying(true)
    try {
      await verifyEmail(cleanToken)
      setVerified(true)
    } catch (error) {
      setVerifyError(getVerifyError(error))
    } finally {
      setVerifying(false)
    }
  }

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setResendError(null)
    setResendSuccess(false)
    const cleanEmail = resendEmail.trim()
    if (!cleanEmail) {
      setResendError('Informe o e-mail para reenviar a verificação.')
      return
    }

    setResending(true)
    try {
      await resendVerificationEmail(cleanEmail)
      setResendSuccess(true)
    } catch (error) {
      const apiError = error as ApiError
      if (apiError?.status === 429) {
        setResendError('Muitas solicitações. Aguarde antes de tentar novamente.')
      } else {
        setResendError(apiError?.problem?.detail ?? 'Não foi possível reenviar o e-mail de verificação.')
      }
    } finally {
      setResending(false)
    }
  }

  return tokenFromUrl ? (
    <Card title="Verificação de e-mail" titleAs="h1" description="Confirmando o e-mail da sua conta.">
      <div className="space-y-4">
        {verifying ? <p className="text-sm text-[var(--muted)]">Validando seu e-mail...</p> : null}
        {verified ? (
          <Notice variant="success" title="E-mail confirmado">
            Seu e-mail foi verificado com sucesso. Você já pode entrar na plataforma.
          </Notice>
        ) : null}
        {verifyError ? <Notice variant="error" title="Não foi possível verificar o e-mail">{verifyError}</Notice> : null}
        <div className="flex flex-wrap gap-3">
          <Link className="btn btn-primary" to="/login">
            Ir para login
          </Link>
          {!verified ? (
            <Link className="btn btn-ghost" to="/verificar-email">
              Solicitar novo e-mail
            </Link>
          ) : null}
        </div>
      </div>
    </Card>
  ) : (
    <Card title="Verificar e-mail" titleAs="h1" description="Confirme seu e-mail ou solicite um novo envio.">
      <div className="space-y-6">
        <form className="space-y-4" onSubmit={handleManualVerify} noValidate>
          <Input
            label="Token de verificação"
            name="token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            helpText="Cole o token recebido por e-mail, caso necessário."
          />
          {verified ? <Notice variant="success">E-mail verificado com sucesso.</Notice> : null}
          {verifyError ? <Notice variant="error">{verifyError}</Notice> : null}
          <Button type="submit" loading={verifying}>
            Verificar e-mail
          </Button>
        </form>

        <div className="border-t border-[var(--border)] pt-6">
          <form className="space-y-4" onSubmit={handleResend} noValidate>
            <Input
              label="E-mail"
              type="email"
              name="email"
              autoComplete="email"
              value={resendEmail}
              onChange={(e) => setResendEmail(e.target.value)}
              required
              maxLength={254}
            />
            {resendSuccess ? (
              <Notice variant="success">
                Se o endereço informado estiver cadastrado e pendente de verificação, enviaremos um
                novo e-mail.
              </Notice>
            ) : null}
            {resendError ? <Notice variant="error">{resendError}</Notice> : null}
            <Button type="submit" variant="secondary" loading={resending}>
              Reenviar e-mail de verificação
            </Button>
          </form>
        </div>

        <p className="text-sm text-[var(--muted)]">
          <Link className="font-bold text-[var(--link)] underline" to="/login">
            Voltar para login
          </Link>
        </p>
      </div>
    </Card>
  )
}
