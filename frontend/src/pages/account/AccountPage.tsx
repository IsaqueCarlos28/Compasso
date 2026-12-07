import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { ThemeToggle } from '../../components/ui/ThemeToggle'
import { useTheme } from '../../theme/useTheme'
import { closeAccount, exportAccount } from '../../services/api/account'
import type { ApiError } from '../../types/api'
import {
  getRateLimitMessage,
  getValidRetryAfterSeconds,
  isSensitiveReauthLockout,
} from '../../services/api/errors'
import { triggerDownload } from '../../utils/download'
import { useSession } from '../../app/providers/sessionContext'
import { useSensitiveCooldown } from '../../app/providers/sensitiveCooldownContext'

function getExportError(error: unknown) {
  const apiError = error as ApiError
  if (apiError?.status === 401) return 'Seu acesso expirou. Entre novamente para continuar.'
  if (apiError?.status === 403) return apiError.problem?.detail ?? 'Senha incorreta ou ação não permitida. Confira a senha e tente novamente.'
  if (apiError?.status === 400) return apiError.problem?.detail ?? 'Confira as informações.'
  if (apiError?.status === 429) return getRateLimitMessage(error, 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.')
  return apiError?.problem?.detail ?? apiError?.problem?.title ?? 'Não foi possível exportar os dados.'
}

function isCommunicationFailure(error: unknown): boolean {
  return error instanceof TypeError
}

function getCloseAccountError(error: unknown): string {
  const apiError = error as ApiError
  if (apiError?.status === 401) return 'Seu acesso expirou. Entre novamente para continuar.'
  if (apiError?.status === 403) return apiError.problem?.detail ?? 'Senha incorreta ou ação não permitida. Confira a senha e tente novamente.'
  if (apiError?.status === 409) return apiError.problem?.detail ?? 'A conta já foi encerrada ou não pode ser encerrada no momento.'
  if (apiError?.status === 429) return getRateLimitMessage(error, 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.')
  if (apiError?.status === 400) return apiError.problem?.detail ?? 'Confira as informações.'
  return apiError?.problem?.detail ?? apiError?.problem?.title ?? 'Não foi possível encerrar a conta.'
}

export function AccountPage() {
  const navigate = useNavigate()
  const { clearSession } = useSession()
  const { theme, toggleTheme } = useTheme()
  // O limitador do Backend é por usuário e compartilhado entre módulos; o estado
  // e o timer pertencem ao SensitiveCooldownProvider, não a esta página.
  const { bloqueado, mensagem, ativarCooldownSensivel } = useSensitiveCooldown()

  const [senha, setSenha] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [exportSuccess, setExportSuccess] = useState(false)

  const [encerrarSenha, setEncerrarSenha] = useState('')
  const [encerrarConfirmar, setEncerrarConfirmar] = useState(false)
  const [encerrando, setEncerrando] = useState(false)
  const [encerramentoError, setEncerramentoError] = useState<string | null>(null)
  const [encerramentoInconclusivo, setEncerramentoInconclusivo] = useState(false)
  const [encerramentoSucesso, setEncerramentoSucesso] = useState(false)

  async function handleExport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setExportError(null)
    setExportSuccess(false)

    if (bloqueado) {
      return
    }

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
      if (isSensitiveReauthLockout(err)) {
        const seconds = getValidRetryAfterSeconds(err)
        ativarCooldownSensivel(seconds)
        // A mensagem do cooldown é exibida pelo estado compartilhado; sem
        // Retry-After válido não há bloqueio e o erro local permanece.
        if (seconds === null) setExportError(getExportError(err))
      } else {
        setExportError(getExportError(err))
      }
    } finally {
      setExporting(false)
    }
  }

  async function handleEncerrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEncerramentoError(null)
    setEncerramentoInconclusivo(false)
    setEncerramentoSucesso(false)

    if (bloqueado) {
      return
    }

    if (!encerrarSenha) {
      setEncerramentoError('Informe sua senha para confirmar o encerramento.')
      return
    }
    if (!encerrarConfirmar) {
      setEncerramentoError('Confirme que você entende que o encerramento é irreversível.')
      return
    }

    setEncerrando(true)
    try {
      await closeAccount(encerrarSenha, true)
      setEncerramentoSucesso(true)
      // A sessão só é limpa/navegação só ocorre após confirmação final explícita (P46/F12).
    } catch (err) {
      const apiError = err as ApiError
      const status = apiError?.status

      if (isSensitiveReauthLockout(err)) {
        const seconds = getValidRetryAfterSeconds(err)
        ativarCooldownSensivel(seconds)
        if (seconds === null) setEncerramentoError(getCloseAccountError(err))
      } else if (isCommunicationFailure(err)) {
        setEncerramentoInconclusivo(true)
      } else if (typeof status === 'number' && status >= 500) {
        setEncerramentoInconclusivo(true)
      } else {
        setEncerramentoError(getCloseAccountError(err))
      }
    } finally {
      setEncerrando(false)
    }
  }

  return (
    <div className="space-y-4">
      {bloqueado && mensagem ? (
        <Notice variant="error" title="Confirmação de senha bloqueada por um tempo">{mensagem}</Notice>
      ) : null}

      <Card title="Aparência" description="Escolha como o Compasso é exibido nesta conta.">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-[var(--muted)]">Tema atual: <span className="font-semibold text-[var(--text)]">{theme === 'escuro' ? 'Escuro' : 'Claro'}</span></p>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </Card>

      <Card title="Documentos legais" description="Consulte os documentos atuais do Compasso.">
        <ul className="space-y-2 text-sm">
          <li><Link className="link-inline font-bold" to="/termos" target="_blank" rel="noreferrer">Termos de Uso</Link></li>
          <li><Link className="link-inline font-bold" to="/politica-privacidade" target="_blank" rel="noreferrer">Política de Privacidade</Link></li>
        </ul>
      </Card>

      <Card
        title="Exportação de dados da conta"
        description="Baixe os principais dados da sua conta em uma planilha (arquivo CSV). Isso não encerra a conta nem tira você do Compasso."
      >
        <form className="space-y-4" onSubmit={handleExport} noValidate>
          <Notice variant="info">
            Para sua segurança, confirme sua senha antes de exportar. O arquivo pode conter dados
            pessoais e informações do seu trabalho; armazene-o com cuidado.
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
          <Button
            type="submit"
            loading={exporting}
            disabled={exporting || bloqueado || !senha}
          >
            {bloqueado ? 'Aguarde para tentar novamente' : 'Exportar dados'}
          </Button>
        </form>
      </Card>

      <Card
        title="Encerramento de conta"
        description="Não pode ser desfeito. Os dados que identificam você são apagados e você sai do Compasso."
      >
        <div className="space-y-4">
          <Notice variant="warning" title="Atenção: não é possível desfazer">
            O encerramento remove dados pessoais da conta, anonimiza seus alunos, tira sua página pública do
            ar e desconecta você. Esta ação não pode ser desfeita. Recomenda-se exportar os dados antes.
          </Notice>

          {encerramentoSucesso ? (
            <Notice variant="success" title="Conta encerrada">
              <p>Sua conta foi encerrada e seus dados pessoais foram anonimizados conforme solicitado.</p>
              <p className="mt-2">Quando estiver pronto, clique abaixo para sair e voltar à tela inicial.</p>
              <div className="mt-4">
                <Button type="button" onClick={() => { clearSession(); navigate('/login', { replace: true }) }}>
                  Ir para a tela inicial
                </Button>
              </div>
            </Notice>
          ) : null}

          {encerramentoInconclusivo ? (
            <Notice variant="warning" title="Resultado não confirmado">
              Não foi possível confirmar se o encerramento foi concluído. A conta pode ter sido
              encerrada mesmo sem a confirmação. Não repita agora. Verifique se consegue
              acessar sua conta em outra aba ou tente novamente mais tarde; se não conseguir acessar,
              o encerramento provavelmente foi concluído.
            </Notice>
          ) : null}

          {encerramentoError ? (
            <Notice variant="error" title="Não foi possível encerrar">{encerramentoError}</Notice>
          ) : null}

          {!encerramentoInconclusivo && !encerramentoSucesso ? (
            <form className="space-y-4" onSubmit={handleEncerrar} noValidate>
              <Input
                label="Senha atual"
                type="password"
                name="senha-encerramento"
                autoComplete="current-password"
                value={encerrarSenha}
                onChange={(e) => setEncerrarSenha(e.target.value)}
                required
              />
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={encerrarConfirmar}
                  onChange={(e) => setEncerrarConfirmar(e.target.checked)}
                />
                <span>
                  Entendo que esta ação é irreversível e que meus dados pessoais serão anonimizados.
                </span>
              </label>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  variant="danger"
                  loading={encerrando}
                  disabled={encerrando || bloqueado || !encerrarSenha || !encerrarConfirmar}
                >
                  {bloqueado ? 'Aguarde para tentar novamente' : 'Encerrar conta'}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      </Card>
    </div>
  )
}
