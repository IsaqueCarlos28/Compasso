import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getRateLimitMessage } from '../../services/api/errors'
import { SessionContext } from './sessionContext'
import { SensitiveCooldownContext, type SensitiveCooldownContextValue } from './sensitiveCooldownContext'

const MENSAGEM_PADRAO = 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.'

/**
 * Estado único do limitador de reautenticação sensível do usuário.
 * O Backend compartilha o limitador entre todas as operações que chamam
 * AutenticacaoService.confirmarSenha(), independentemente do módulo.
 */
export function SensitiveCooldownProvider({ children }: { children: ReactNode }) {
  const session = useContext(SessionContext)
  const usuarioId = session?.user?.id ?? null

  const [bloqueado, setBloqueado] = useState(false)
  const [segundos, setSegundos] = useState<number | null>(null)
  const expiraEmRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const usuarioAnteriorRef = useRef<string | null>(null)

  const limpar = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    expiraEmRef.current = 0
    setBloqueado(false)
    setSegundos(null)
  }, [])

  const ativarCooldownSensivel = useCallback((retryAfterSeconds: number | null | undefined) => {
    if (typeof retryAfterSeconds !== 'number' || !Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 0) {
      return
    }

    const agora = Date.now()
    const novaExpiracao = agora + retryAfterSeconds * 1000
    // Um 429 atrasado com prazo menor não pode reduzir um bloqueio vigente maior.
    if (novaExpiracao <= expiraEmRef.current) {
      return
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    expiraEmRef.current = novaExpiracao
    setSegundos(retryAfterSeconds)
    setBloqueado(true)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      expiraEmRef.current = 0
      setBloqueado(false)
      setSegundos(null)
    }, novaExpiracao - agora)
  }, [])

  // Logout, sessão indisponível sem usuário e troca de usuário não podem herdar o cooldown.
  useEffect(() => {
    if (usuarioAnteriorRef.current !== usuarioId) {
      usuarioAnteriorRef.current = usuarioId
      // eslint-disable-next-line react-hooks/set-state-in-effect
      limpar()
    }
  }, [usuarioId, limpar])

  // Navegação desmonta consumidores, mas não o provider: só ele cancela o timer.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  const mensagem = useMemo(
    () => (bloqueado && segundos !== null ? getRateLimitMessage({ retryAfterSeconds: segundos }, MENSAGEM_PADRAO) : null),
    [bloqueado, segundos],
  )

  const value = useMemo<SensitiveCooldownContextValue>(
    () => ({ bloqueado, segundos, mensagem, ativarCooldownSensivel }),
    [bloqueado, segundos, mensagem, ativarCooldownSensivel],
  )

  return <SensitiveCooldownContext.Provider value={value}>{children}</SensitiveCooldownContext.Provider>
}
