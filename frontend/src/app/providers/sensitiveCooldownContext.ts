import { createContext, useContext } from 'react'

export interface SensitiveCooldownContextValue {
  bloqueado: boolean
  segundos: number | null
  mensagem: string | null
  ativarCooldownSensivel: (retryAfterSeconds: number | null | undefined) => void
}

export const SensitiveCooldownContext = createContext<SensitiveCooldownContextValue | null>(null)

const INATIVO: SensitiveCooldownContextValue = {
  bloqueado: false,
  segundos: null,
  mensagem: null,
  ativarCooldownSensivel: () => {},
}

/** Retorna o cooldown sensível da sessão; fora do provider, opera como desbloqueado. */
export function useSensitiveCooldown() {
  return useContext(SensitiveCooldownContext) ?? INATIVO
}
