import { Outlet } from 'react-router-dom'
import { VLibrasWidget } from '../../pages/public-page/VLibrasWidget'

export function AuthLayout() {
  return (
    <div className="app-shell min-h-screen px-4 py-8 sm:px-6">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-[var(--ink)]"
      >
        Pular para o conteúdo
      </a>
      <VLibrasWidget />
      <div className="mx-auto max-w-md space-y-6">
        <header className="space-y-2 text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-[var(--muted)] uppercase">Compasso</p>
          <p className="font-[Lora,Georgia,serif] text-2xl font-semibold text-[var(--ink)]">
            Área do professor
          </p>
        </header>
        <main id="conteudo-principal" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
