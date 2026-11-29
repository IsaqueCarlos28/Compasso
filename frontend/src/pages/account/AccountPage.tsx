import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../components/ui'
import { closeAccount, exportAccount } from '../../services/api/account'
import type { ApiError } from '../../types/api'
import { getRateLimitMessage } from '../../services/api/errors'
import { triggerDownload } from '../../utils/download'
import { useSession } from '../../app/providers/sessionContext'

function getExportError(error: unknown) {
  const apiError = error as ApiError
  if (apiError?.status === 401) return 'Senha inválida ou sessão expirada. Verifique a senha e tente novamente.'
  if (apiError?.status === 403) return 'Você não tem permissão para exportar esta conta.'
  if (apiError?.status === 400) return apiError.problem?.detail ?? 'Verifique os dados informados.'
  if (apiError?.status === 429) return getRateLimitMessage(error, 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.')
  return apiError?.problem?.detail ?? apiError?.problem?.title ?? 'Não foi possível exportar os dados.'
}

function isCommunicationFailure(error: unknown): boolean {
  return error instanceof TypeError
}

function getCloseAccountError(error: unknown): string {
  const apiError = error as ApiError
  if (apiError?.status === 401) return 'Senha inválida ou sessão expirada. Verifique a senha e tente novamente.'
  if (apiError?.status === 403) return 'Você não tem permissão para encerrar esta conta.'
  if (apiError?.status === 409) return apiError.problem?.detail ?? 'A conta já foi encerrada ou não pode ser encerrada no estado atual.'
  if (apiError?.status === 429) return getRateLimitMessage(error, 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.')
  if (apiError?.status === 400) return apiError.problem?.detail ?? 'Verifique os dados informados.'
  return apiError?.problem?.detail ?? apiError?.problem?.title ?? 'Não foi possível encerrar a conta.'
}

export function AccountPage() {
  const navigate = useNavigate()
  const { clearSession } = useSession()

  const [senha, setSenha] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [exportSuccess, setExportSuccess] = useState(false)
  const [exportacaoBloqueada, setExportacaoBloqueada] = useState(false)
  const exportacaoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [encerrarSenha, setEncerrarSenha] = useState('')
  const [encerrarConfirmar, setEncerrarConfirmar] = useState(false)
  const [encerrando, setEncerrando] = useState(false)
  const [encerramentoError, setEncerramentoError] = useState<string | null>(null)
  const [encerramentoInconclusivo, setEncerramentoInconclusivo] = useState(false)
  const [encerramentoSucesso, setEncerramentoSucesso] = useState(false)
  const [encerramentoBloqueado, setEncerramentoBloqueado] = useState(false)
  const encerramentoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (exportacaoTimerRef.current) {
        clearTimeout(exportacaoTimerRef.current)
        exportacaoTimerRef.current = null
      }
      if (encerramentoTimerRef.current) {
        clearTimeout(encerramentoTimerRef.current)
        encerramentoTimerRef.current = null
      }
    }
  }, [])

  async function handleExport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setExportError(null)
    setExportSuccess(false)

    if (exportacaoBloqueada) {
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
      setExportError(getExportError(err))
      const apiError = err as ApiError
      if (apiError?.status === 429) {
        const seconds = apiError?.retryAfterSeconds
        if (typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0) {
          setExportacaoBloqueada(true)
          if (exportacaoTimerRef.current) clearTimeout(exportacaoTimerRef.current)
          exportacaoTimerRef.current = setTimeout(() => {
            setExportacaoBloqueada(false)
            exportacaoTimerRef.current = null
          }, seconds * 1000)
        }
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

    if (encerramentoBloqueado) {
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
      clearSession()
      navigate('/', { replace: true })
    } catch (err) {
      const apiError = err as ApiError
      const status = apiError?.status

      if (status === 429) {
        setEncerramentoError(getCloseAccountError(err))
        const seconds = apiError?.retryAfterSeconds
        if (typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0) {
          setEncerramentoBloqueado(true)
          if (encerramentoTimerRef.current) clearTimeout(encerramentoTimerRef.current)
          encerramentoTimerRef.current = setTimeout(() => {
            setEncerramentoBloqueado(false)
            encerramentoTimerRef.current = null
          }, seconds * 1000)
        }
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
          <Button
            type="submit"
            loading={exporting}
            disabled={exporting || exportacaoBloqueada || !senha}
          >
            {exportacaoBloqueada ? 'Aguarde para tentar novamente' : 'Exportar dados'}
          </Button>
        </form>
      </Card>

      <Card
        title="Encerramento de conta"
        description="Fluxo sensível e irreversível. O encerramento anonimiza os dados da conta e invalida a sessão."
      >
        <div className="space-y-4">
          <Notice variant="warning" title="Atenção: operação irreversível">
            O encerramento remove dados pessoais da conta, anonimiza alunos, despublica a página pública
            e invalida a sessão. Esta ação não pode ser desfeita. Recomenda-se exportar os dados antes.
          </Notice>

          {encerramentoSucesso ? (
            <Notice variant="success">Conta encerrada. Redirecionando...</Notice>
          ) : null}

          {encerramentoInconclusivo ? (
            <Notice variant="warning" title="Resultado não confirmado">
              Não foi possível confirmar se o encerramento foi concluído. A operação pode ter sido
              processada mesmo sem resposta. Não repita imediatamente a operação. Verifique se consegue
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
                  disabled={encerrando || encerramentoBloqueado || !encerrarSenha || !encerrarConfirmar}
                >
                  {encerramentoBloqueado ? 'Aguarde para tentar novamente' : 'Encerrar conta'}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      </Card>
    </div>
  )
}
