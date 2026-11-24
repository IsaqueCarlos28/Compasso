import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { exportAccount } from '../../services/api/account'
import type { ApiError } from '../../types/api'

function getExportError(error: unknown) {
  const apiError = error as ApiError
  if (apiError?.status === 401) return 'Senha inválida ou sessão expirada. Verifique a senha e tente novamente.'
  if (apiError?.status === 403) return 'Você não tem permissão para exportar esta conta.'
  if (apiError?.status === 400) return apiError.problem?.detail ?? 'Verifique os dados informados.'
  return apiError?.problem?.detail ?? apiError?.problem?.title ?? 'Não foi possível exportar os dados.'
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function AccountPage() {
  const [senha, setSenha] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [exportSuccess, setExportSuccess] = useState(false)

  async function handleExport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setExportError(null)
    setExportSuccess(false)
    if (!senha) {
      setExportError('Informe sua senha para confirmar a exportação.')
      return
    }

    setExporting(true)
    try {
      const { blob, filename } = await exportAccount(senha)
      triggerDownload(blob, filename ?? 'compasso-exportacao-conta.csv')
      setExportSuccess(true)
      setSenha('')
    } catch (err) {
      setExportError(getExportError(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card
        title="Exportação de dados da conta"
        description="Exporte os dados essenciais da sua conta em CSV. A exportação não encerra a conta nem invalida sua sessão."
      >
        <form className="space-y-4" onSubmit={handleExport} noValidate>
          <Notice variant="info">
            Para sua segurança, confirme sua senha antes de exportar. O arquivo pode conter dados
            pessoais e operacionais; armazene-o com cuidado.
          </Notice>
          <Input
            label="Senha atual"
            type="password"
            name="senha"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
          {exportError ? <Notice variant="error" title="Não foi possível exportar">{exportError}</Notice> : null}
          {exportSuccess ? <Notice variant="success">Exportação concluída. Verifique o arquivo baixado.</Notice> : null}
          <Button type="submit" loading={exporting}>Exportar dados</Button>
        </form>
      </Card>

      <Card
        title="Encerramento de conta"
        description="Fluxo sensível e irreversível, sujeito à decisão normativa aprovada."
      >
        <div className="space-y-4">
          <Notice variant="warning" title="Encerramento bloqueado nesta fase">
            O encerramento de conta depende da Fase 2.7 do Backend e da decisão normativa aprovada.
            Nesta etapa, nenhuma ação destrutiva é executada e não simulamos sucesso.
          </Notice>
          <p className="text-sm text-[var(--muted)]">
            Quando o fluxo estiver disponível, ele exigirá exportação prévia, nova autenticação por
            senha e confirmação explícita, conforme RF35/RF44 e especificação de usuário.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="danger" disabled>
              Encerrar conta (indisponível)
            </Button>
            <Link className="btn btn-ghost" to="/termos">
              Ler Termos de Uso
            </Link>
          </div>
        </div>
      </Card>
    </div>
  )
}
