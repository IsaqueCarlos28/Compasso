import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getRateLimitMessage } from '../../services/api/errors'
import { SessionContext } from './sessionContext'
import { SensitiveCooldownContext, type SensitiveCooldownContextValue } from './sensitiveCooldownContext'

const MENSAGEM_PADRAO = 'Muitas tentativas de confirmação. Aguarde antes de tentar novamente.'
const INTERVALO_CONTAGEM_MS = 1000

/** Segundos restantes derivados do prazo absoluto; nunca negativo. */
function calcularSegundosRestantes(expiraEm: number): number {
  return Math.max(0, Math.ceil((expiraEm - Date.now()) / 1000))
}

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
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const usuarioAnteriorRef = useRef<string | null>(null)

  const pararTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const limpar = useCallback(() => {
    pararTimer()
    expiraEmRef.current = 0
    setBloqueado(false)
    setSegundos(null)
  }, [pararTimer])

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

    pararTimer()
    expiraEmRef.current = novaExpiracao
    setBloqueado(true)
    setSegundos(Math.max(1, calcularSegundosRestantes(novaExpiracao)))
    // Um único intervalo deriva o tempo restante do prazo absoluto, sem
    // acumular contagens nem criar timers concorrentes.
    timerRef.current = setInterval(() => {
      const restante = calcularSegundosRestantes(expiraEmRef.current)
      if (restante <= 0) {
        pararTimer()
        expiraEmRef.current = 0
        setBloqueado(false)
        setSegundos(null)
        return
      }
      setSegundos(restante)
    }, INTERVALO_CONTAGEM_MS)
  }, [pararTimer])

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
      pararTimer()
    }
  }, [pararTimer])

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
