import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { resendVerificationEmail, verifyEmail } from '../../services/api/auth'
import { getRateLimitMessage } from '../../services/api/errors'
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
  const [resendMessage, setResendMessage] = useState<string | null>(null)
  const [resendError, setResendError] = useState<string | null>(null)

  const autoVerifyOperation = useRef<{ token: string; promise: Promise<void> } | null>(null)

  async function submitVerification(value: string) {
    const cleanToken = value.trim()
    if (!cleanToken || verifying) return
    setVerifying(true)
    setVerifyError(null)
    try {
      await verifyEmail(cleanToken)
      setVerified(true)
    } catch (err) {
      setVerifyError(getVerifyError(err))
    } finally {
      setVerifying(false)
    }
  }

  useEffect(() => {
    if (!tokenFromUrl) {
      setVerifying(false)
      setVerified(false)
      setVerifyError(null)
      return
    }

    let active = true
    const currentOperation = autoVerifyOperation.current
    const promise =
      currentOperation?.token === tokenFromUrl
        ? currentOperation.promise
        : verifyEmail(tokenFromUrl)

    if (currentOperation?.token !== tokenFromUrl) {
      autoVerifyOperation.current = { token: tokenFromUrl, promise }
    }

    setVerifying(true)
    setVerified(false)
    setVerifyError(null)

    void promise.then(
      () => {
        if (active) setVerified(true)
      },
      (err) => {
        if (active) setVerifyError(getVerifyError(err))
      },
    ).finally(() => {
      if (active) setVerifying(false)
    })

    return () => {
      active = false
    }
  }, [tokenFromUrl])

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await submitVerification(token)
  }

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setResendError(null)
    setResendMessage(null)
    const email = resendEmail.trim()
    if (!email) {
      setResendError('Informe o e-mail para reenviar a verificação.')
      return
    }
    setResending(true)
    try {
      await resendVerificationEmail(email)
      setResendMessage(
        'Se o endereço informado estiver cadastrado, enviaremos um novo e-mail de verificação caso ele ainda precise ser confirmado.',
      )
    } catch (err) {
      const apiError = err as ApiError
      if (apiError?.status === 429) {
        setResendError(getRateLimitMessage(apiError, 'Muitas tentativas. Aguarde antes de tentar novamente.'))
      } else {
        setResendError(apiError?.problem?.detail ?? 'Não foi possível solicitar o reenvio.')
      }
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card title="Verificar e-mail" titleAs="h1" description="Confirme seu endereço de e-mail para ativar a conta.">
        {verified ? (
          <div className="space-y-4">
            <Notice variant="success" title="E-mail confirmado">
              Sua conta foi verificada com sucesso. Você já pode entrar.
            </Notice>
            <Link className="btn btn-primary" to="/login">
              Ir para a entrada
            </Link>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleVerify} noValidate>
            {verifying ? <Notice variant="info">Validando o link de verificação...</Notice> : null}
            <Input
              label="Código de verificação"
              name="token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              helpText="Se o campo estiver vazio, cole o código recebido por e-mail."
              required
            />
            {verifyError ? <Notice variant="error" title="Verificação não concluída">{verifyError}</Notice> : null}
            <Button type="submit" loading={verifying}>
              Confirmar e-mail
            </Button>
          </form>
        )}
      </Card>

      {!verified ? (
        <Card title="Reenviar verificação" description="Não recebeu o e-mail ou o link expirou?">
          <form className="space-y-4" onSubmit={handleResend} noValidate>
            <Input
              label="E-mail"
              type="email"
              name="resendEmail"
              autoComplete="email"
              value={resendEmail}
              onChange={(e) => setResendEmail(e.target.value)}
              required
              maxLength={254}
            />
            {resendMessage ? <Notice variant="success">{resendMessage}</Notice> : null}
            {resendError ? <Notice variant="error">{resendError}</Notice> : null}
            <Button type="submit" variant="secondary" loading={resending}>
              Reenviar e-mail
            </Button>
          </form>
        </Card>
      ) : null}
    </div>
  )
}
