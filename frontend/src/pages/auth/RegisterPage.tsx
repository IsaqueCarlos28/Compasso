import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { register } from '../../services/api/auth'
import { getRateLimitMessage } from '../../services/api/errors'
import type { ApiError } from '../../types/api'

interface FieldErrors {
  nome?: string
  razaoSocial?: string
  cnpj?: string
  email?: string
  senha?: string
  confirmarSenha?: string
  emailContato?: string
  telefoneContato?: string
}

function validate(values: {
  nome: string
  razaoSocial: string
  cnpj: string
  email: string
  senha: string
  confirmarSenha: string
  emailContato: string
  telefoneContato: string
}): FieldErrors {
  const errors: FieldErrors = {}
  const email = values.email.trim()
  const nome = values.nome.trim()
  const razaoSocial = values.razaoSocial.trim()
  const cnpj = values.cnpj.replace(/[^0-9A-Za-z]/g, '').toUpperCase()

  if (!nome) errors.nome = 'Informe o nome.'
  if (!razaoSocial) errors.razaoSocial = 'Informe a razão social.'
  if (!cnpj) errors.cnpj = 'Informe o CNPJ.'
  else if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj))
    errors.cnpj = 'O CNPJ deve ter 14 caracteres: 12 letras ou números e 2 números no final.'

  if (!email) errors.email = 'Informe o e-mail.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Informe um e-mail válido.'

  if (!values.senha) errors.senha = 'Informe a senha.'
  else {
    const bytes = new TextEncoder().encode(values.senha).length
    if (bytes < 8 || bytes > 72 || !/[A-Za-z]/.test(values.senha) || !/\d/.test(values.senha)) {
      errors.senha = 'Use de 8 a 72 caracteres, com pelo menos uma letra e um número. Em senhas longas, acentos e emojis reduzem esse limite.'
    }
  }

  if (!values.confirmarSenha) errors.confirmarSenha = 'Confirme a senha.'
  else if (values.confirmarSenha !== values.senha) errors.confirmarSenha = 'As senhas não coincidem.'

  if (values.emailContato.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.emailContato.trim())) {
    errors.emailContato = 'Informe um e-mail de contato válido.'
  }

  return errors
}

function mapProblemErrors(error: ApiError): FieldErrors {
  const fieldErrors: FieldErrors = {}
  for (const issue of error.problem?.errors ?? []) {
    if (issue.field in fieldErrors) continue
    if (
      ['nome', 'razaoSocial', 'cnpj', 'email', 'senha', 'emailContato', 'telefoneContato'].includes(
        issue.field,
      )
    ) {
      fieldErrors[issue.field as keyof FieldErrors] = issue.message
    }
  }
  return fieldErrors
}

export function RegisterPage() {
  const [values, setValues] = useState({
    nome: '',
    razaoSocial: '',
    cnpj: '',
    email: '',
    senha: '',
    confirmarSenha: '',
    emailContato: '',
    telefoneContato: '',
  })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function update(field: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const nextErrors = validate(values)
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await register({
        email: values.email.trim(),
        senha: values.senha,
        nome: values.nome.trim(),
        razaoSocial: values.razaoSocial.trim(),
        cnpj: values.cnpj.replace(/[^0-9A-Za-z]/g, '').toUpperCase(),
        emailContato: values.emailContato.trim() || null,
        telefoneContato: values.telefoneContato.trim() || null,
      })
      setSuccess(true)
    } catch (err) {
      const apiError = err as ApiError
      const problemFieldErrors = mapProblemErrors(apiError)
      if (Object.keys(problemFieldErrors).length > 0) setFieldErrors(problemFieldErrors)
      if (apiError?.status === 429) {
        setError(getRateLimitMessage(apiError, 'Muitas tentativas. Aguarde antes de tentar novamente.'))
      } else if (apiError?.status === 400 && Object.keys(problemFieldErrors).length === 0) {
        setError(apiError.problem?.detail ?? 'Confira as informações.')
      } else if (apiError?.status !== 400) {
        setError(apiError?.problem?.detail ?? 'Não foi possível concluir o cadastro. Tente novamente.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <Card title="Cadastro recebido" titleAs="h1" description="Verifique seu e-mail para continuar.">
        <div className="space-y-4">
          <Notice variant="success" title="Pedido recebido">
            Se o endereço informado puder receber o cadastro, enviaremos instruções para verificação
            de e-mail. Verifique também a caixa de spam (lixo eletrônico).
          </Notice>
          <p className="text-sm text-[var(--muted)]">
            Já confirmou o e-mail?{' '}
            <Link className="font-bold text-[var(--link)] underline" to="/login">
              Entrar
            </Link>
          </p>
        </div>
      </Card>
    )
  }

  return (
    <Card title="Criar conta" titleAs="h1" description="Cadastre-se para começar a usar o Compasso.">
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          label="Nome"
          name="nome"
          autoComplete="name"
          value={values.nome}
          onChange={(e) => update('nome', e.target.value)}
          error={fieldErrors.nome}
          required
          maxLength={150}
        />
        <Input
          label="Razão social"
          name="razaoSocial"
          value={values.razaoSocial}
          onChange={(e) => update('razaoSocial', e.target.value)}
          error={fieldErrors.razaoSocial}
          required
          maxLength={200}
        />
        <Input
          label="CNPJ"
          name="cnpj"
          value={values.cnpj}
          onChange={(e) => update('cnpj', e.target.value)}
          error={fieldErrors.cnpj}
          helpText="14 caracteres, sem pontos ou traços. Pode ter letras."
          required
          maxLength={18}
        />
        <Input
          label="E-mail"
          type="email"
          name="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => update('email', e.target.value)}
          error={fieldErrors.email}
          required
          maxLength={254}
        />
        <Input
          label="Senha"
          type="password"
          name="senha"
          autoComplete="new-password"
          value={values.senha}
          onChange={(e) => update('senha', e.target.value)}
          error={fieldErrors.senha}
          helpText="De 8 a 72 caracteres, com pelo menos uma letra e um número. Em senhas longas, acentos e emojis reduzem esse limite."
          required
        />
        <Input
          label="Confirmar senha"
          type="password"
          name="confirmarSenha"
          autoComplete="new-password"
          value={values.confirmarSenha}
          onChange={(e) => update('confirmarSenha', e.target.value)}
          error={fieldErrors.confirmarSenha}
          required
        />
        <Input
          label="E-mail de contato (opcional)"
          type="email"
          name="emailContato"
          value={values.emailContato}
          onChange={(e) => update('emailContato', e.target.value)}
          error={fieldErrors.emailContato}
          maxLength={254}
        />
        <Input
          label="Telefone de contato (opcional)"
          name="telefoneContato"
          autoComplete="tel"
          value={values.telefoneContato}
          onChange={(e) => update('telefoneContato', e.target.value)}
          error={fieldErrors.telefoneContato}
          maxLength={30}
        />

        <p className="text-xs text-[var(--muted)]">
          Ao criar a conta, você declara que leu os{' '}
          <Link className="font-bold text-[var(--link)] underline" to="/termos" target="_blank" rel="noreferrer">
            Termos de Uso
          </Link>{' '}
          e a{' '}
          <Link
            className="font-bold text-[var(--link)] underline"
            to="/politica-privacidade"
            target="_blank"
            rel="noreferrer"
          >
            Política de Privacidade
          </Link>
          . O aceite formal será registrado no primeiro acesso.
        </p>

        {error ? <Notice variant="error" title="Não foi possível concluir o cadastro">{error}</Notice> : null}

        <Button type="submit" className="w-full" loading={submitting}>
          Criar conta
        </Button>
      </form>

      <p className="mt-4 text-sm text-[var(--muted)]">
        Já tem conta?{' '}
        <Link className="font-bold text-[var(--link)] underline" to="/login">
          Entrar
        </Link>
      </p>
    </Card>
  )
}
