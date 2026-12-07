import { useEffect, useRef } from 'react'

const VLIBRAS_SCRIPT_SRC = 'https://vlibras.gov.br/app/vlibras-plugin.js'
const VLIBRAS_BASE_URL = 'https://vlibras.gov.br/app'
const VLIBRAS_SCRIPT_TIMEOUT_MS = 10_000

interface VLibrasWidgetConstructor {
  new (url: string): unknown
}

interface VLibrasWindow extends Window {
  VLibras?: {
    Widget?: VLibrasWidgetConstructor
  }
}

let scriptPromise: Promise<void> | null = null

function carregarScriptVlibras(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve()
  }

  const janela = window as VLibrasWindow
  if (janela.VLibras?.Widget) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<void>((resolve) => {
    let concluido = false
    const finalizar = () => {
      if (concluido) return
      concluido = true
      window.clearTimeout(timeoutId)
      resolve()
    }

    // Se a rede falhar ou demorar, a página pública continua funcional.
    const timeoutId = window.setTimeout(finalizar, VLIBRAS_SCRIPT_TIMEOUT_MS)

    const scriptExistente = document.querySelector<HTMLScriptElement>(
      `script[src="${VLIBRAS_SCRIPT_SRC}"]`,
    )

    if (scriptExistente) {
      if (janela.VLibras?.Widget) {
        finalizar()
        return
      }
      scriptExistente.addEventListener('load', finalizar, { once: true })
      scriptExistente.addEventListener('error', finalizar, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = VLIBRAS_SCRIPT_SRC
    script.async = true
    script.dataset.compassoVlibras = 'true'
    script.addEventListener('load', finalizar, { once: true })
    script.addEventListener('error', finalizar, { once: true })
    document.head.appendChild(script)
  })

  return scriptPromise
}

function instanciarWidget(container: HTMLElement | null) {
  if (!container || container.dataset.vlibrasInstanciado === 'true') return
  const Widget = (window as VLibrasWindow).VLibras?.Widget
  if (!Widget) return

  try {
    new Widget(VLIBRAS_BASE_URL)
    container.dataset.vlibrasInstanciado = 'true'
  } catch {
    // O widget é um recurso acessório; a página pública continua funcional.
  }
}

// Atributos oficiais do VLibras que não fazem parte da tipagem de elementos HTML.
const ATRIBUTOS_CONTAINER = { vw: 'true' }
const ATRIBUTOS_BOTAO = { 'vw-access-button': 'true' }
const ATRIBUTOS_WRAPPER = { 'vw-plugin-wrapper': 'true' }

/**
 * Estrutura e inicialização oficiais do VLibras, montadas somente enquanto a
 * página pública está ativa. O carregamento do script é compartilhado e
 * idempotente, e qualquer falha externa é silenciosa.
 */
export function VLibrasWidget() {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let ativo = true
    const container = containerRef.current

    void carregarScriptVlibras()
      .then(() => {
        if (ativo) instanciarWidget(container)
      })
      .catch(() => undefined)

    return () => {
      ativo = false
    }
  }, [])

  return (
    <div ref={containerRef} {...ATRIBUTOS_CONTAINER} className="pp-vlibras enabled">
      <div {...ATRIBUTOS_BOTAO} className="active" />
      <div {...ATRIBUTOS_WRAPPER}>
        <div className="vw-plugin-top-wrapper" />
      </div>
    </div>
  )
}
