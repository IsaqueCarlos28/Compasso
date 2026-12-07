import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { confirmPasswordRecovery } from '../../services/api/auth'
import type { ApiError } from '../../types/api'

function validatePassword(senha: string) {
  const bytes = new TextEncoder().encode(senha).length
  return bytes >= 8 && bytes <= 72 && /[A-Za-z]/.test(senha) && /\d/.test(senha)
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const [token, setToken] = useState(searchParams.get('token')?.trim() ?? '')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ token?: string; novaSenha?: string; confirmarSenha?: string }>({})

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const nextErrors: typeof fieldErrors = {}
    if (!token.trim()) nextErrors.token = 'Informe o código recebido por e-mail.'
    if (!novaSenha) nextErrors.novaSenha = 'Informe a nova senha.'
    else if (!validatePassword(novaSenha))
      nextErrors.novaSenha = 'Use de 8 a 72 caracteres, com pelo menos uma letra e um número. Em senhas longas, acentos e emojis reduzem esse limite.'
    if (!confirmarSenha) nextErrors.confirmarSenha = 'Confirme a nova senha.'
    else if (confirmarSenha !== novaSenha) nextErrors.confirmarSenha = 'As senhas não coincidem.'
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await confirmPasswordRecovery(token.trim(), novaSenha)
      setSuccess(true)
    } catch (err) {
      const apiError = err as ApiError
      if (apiError?.status === 409 || apiError?.status === 400) {
        setError(
          apiError.problem?.detail ??
            'O link de recuperação é inválido, expirou ou já foi utilizado. Peça um novo link.',
        )
      } else {
        setError(apiError?.problem?.detail ?? 'Não foi possível redefinir a senha. Tente novamente.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card title="Redefinir senha" titleAs="h1" description="Defina uma nova senha para sua conta.">
      {success ? (
        <div className="space-y-4">
          <Notice variant="success" title="Senha redefinida">
            Sua senha foi alterada com sucesso. Você já pode entrar com a nova senha.
          </Notice>
          <Link className="btn btn-primary" to="/login">
            Ir para a entrada
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input
            label="Código de recuperação"
            name="token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            error={fieldErrors.token}
            helpText="Se o campo estiver vazio, cole o código recebido por e-mail."
            required
          />
          <Input
            label="Nova senha"
            type="password"
            name="novaSenha"
            autoComplete="new-password"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            error={fieldErrors.novaSenha}
            helpText="De 8 a 72 caracteres, com pelo menos uma letra e um número. Em senhas longas, acentos e emojis reduzem esse limite."
            required
          />
          <Input
            label="Confirmar nova senha"
            type="password"
            name="confirmarSenha"
            autoComplete="new-password"
            value={confirmarSenha}
            onChange={(e) => setConfirmarSenha(e.target.value)}
            error={fieldErrors.confirmarSenha}
            required
          />
          {error ? <Notice variant="error" title="Não foi possível redefinir a senha">{error}</Notice> : null}
          <Button type="submit" className="w-full" loading={submitting}>
            Redefinir senha
          </Button>
          <p className="text-sm text-[var(--muted)]">
            <Link className="font-bold text-[var(--link)] underline" to="/recuperar-senha">
              Solicitar novo link
            </Link>
          </p>
        </form>
      )}
    </Card>
  )
}
