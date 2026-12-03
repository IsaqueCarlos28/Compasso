import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/providers/sessionContext'
import { Button, Card, Input, Notice } from '../../components/ui'
import { getProfessorProfile, patchProfessorProfile } from '../../services/api/professor'
import type { ApiError } from '../../types/api'
import type { ProfessorProfile } from '../../types/professor'

function getErrorMessage(error: unknown) {
  const apiError = error as ApiError
  return apiError?.problem?.detail ?? apiError?.problem?.title ?? 'Não foi possível concluir a operação.'
}

function isUnauthorizedSession(error: unknown) {
  const apiError = error as ApiError
  return apiError?.status === 401 && apiError.problem?.code === 'UNAUTHORIZED'
}

export function ProfilePage() {
  const { clearSession } = useSession()
  const [profile, setProfile] = useState<ProfessorProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [razaoSocial, setRazaoSocial] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<{ nome?: string; razaoSocial?: string }>({})

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setLoadError(null)
      try {
        const data = await getProfessorProfile()
        if (!active) return
        setProfile(data)
        setNome(data.nome)
        setRazaoSocial(data.razaoSocial)
      } catch (err) {
        if (!active) return
        const apiError = err as ApiError
        if (isUnauthorizedSession(apiError)) {
          clearSession()
          return
        }
        if (apiError?.status === 401) {
          setLoadError(getErrorMessage(err))
        } else if (apiError?.status === 403) {
          setLoadError('Você não tem permissão para acessar este perfil.')
        } else if (apiError?.status === 404) {
          setLoadError('Perfil não encontrado.')
        } else {
          setLoadError(getErrorMessage(err))
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [clearSession])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile) return
    setSaveError(null)
    setSaveSuccess(false)

    const nextErrors: { nome?: string; razaoSocial?: string } = {}
    const cleanNome = nome.trim()
    const cleanRazao = razaoSocial.trim()
    if (!cleanNome) nextErrors.nome = 'Informe o nome.'
    if (!cleanRazao) nextErrors.razaoSocial = 'Informe a razão social.'
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const patch: { nome?: string; razaoSocial?: string } = {}
    if (cleanNome !== profile.nome) patch.nome = cleanNome
    if (cleanRazao !== profile.razaoSocial) patch.razaoSocial = cleanRazao
    if (Object.keys(patch).length === 0) {
      setSaveSuccess(true)
      return
    }

    setSaving(true)
    try {
      const updated = await patchProfessorProfile(patch)
      setProfile(updated)
      setNome(updated.nome)
      setRazaoSocial(updated.razaoSocial)
      setSaveSuccess(true)
    } catch (err) {
      const apiError = err as ApiError
      if (isUnauthorizedSession(apiError)) {
        clearSession()
        return
      }
      if (apiError?.status === 400 || apiError?.status === 409) {
        const issues = apiError.problem?.errors ?? []
        const mapped: { nome?: string; razaoSocial?: string } = {}
        for (const issue of issues) {
          if (issue.field === 'nome' || issue.field === 'razaoSocial') mapped[issue.field] = issue.message
        }
        if (Object.keys(mapped).length > 0) setFieldErrors(mapped)
        setSaveError(getErrorMessage(err))
      } else if (apiError?.status === 401) {
        setSaveError(getErrorMessage(err))
      } else if (apiError?.status === 403) {
        setSaveError('Você não tem permissão para atualizar este perfil.')
      } else if (apiError?.status === 404) {
        setSaveError('Perfil não encontrado.')
      } else {
        setSaveError(getErrorMessage(err))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card title="Meus dados" description="Consulte e edite seus dados cadastrais.">
        {loading ? (
          <p className="text-sm text-[var(--muted)]" role="status">Carregando perfil...</p>
        ) : loadError ? (
          <Notice variant="error" title="Não foi possível carregar o perfil">
            <p>{loadError}</p>
            {loadError.includes('sessão') ? (
              <p className="mt-2">
                <Link className="font-bold underline" to="/login">Ir para login</Link>
              </p>
            ) : null}
          </Notice>
        ) : profile ? (
          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <Input
              label="Nome"
              name="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              error={fieldErrors.nome}
              required
              maxLength={150}
              autoComplete="name"
            />
            <Input
              label="Razão social"
              name="razaoSocial"
              value={razaoSocial}
              onChange={(e) => setRazaoSocial(e.target.value)}
              error={fieldErrors.razaoSocial}
              required
              maxLength={200}
            />

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm">
              <p className="font-bold">Dados de identificação</p>
              <dl className="mt-2 space-y-1 text-[var(--muted)]">
                <div><dt className="inline font-semibold text-[var(--text)]">CNPJ: </dt><dd className="inline">{profile.cnpj}</dd></div>
                <div><dt className="inline font-semibold text-[var(--text)]">E-mail de contato público: </dt><dd className="inline">{profile.emailContato ?? 'Não informado'}</dd></div>
                <div><dt className="inline font-semibold text-[var(--text)]">Telefone/WhatsApp de contato: </dt><dd className="inline">{profile.telefoneContato ?? 'Não informado'}</dd></div>
                <div><dt className="inline font-semibold text-[var(--text)]">Instagram: </dt><dd className="inline">{profile.instagramUrl ?? 'Não informado'}</dd></div>
              </dl>
              <p className="mt-3 text-xs text-[var(--muted)]">
                CNPJ e canais públicos de contato não são editados nesta tela. Para atualizar os canais
                públicos, use a{' '}
                <Link className="link-inline font-bold" to="/app/pagina-publica">
                  Página pública
                </Link>
                .
              </p>
            </div>

            {saveSuccess ? <Notice variant="success">Dados cadastrais atualizados.</Notice> : null}
            {saveError ? <Notice variant="error" title="Não foi possível salvar">{saveError}</Notice> : null}

            <Button type="submit" loading={saving}>Salvar alterações</Button>
          </form>
        ) : null}
      </Card>
    </div>
  )
}
