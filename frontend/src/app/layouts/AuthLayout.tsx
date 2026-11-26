import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <div className="app-shell min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-md space-y-6">
        <header className="space-y-2 text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-[var(--muted)] uppercase">Compasso</p>
          <p className="font-[Lora,Georgia,serif] text-2xl font-semibold text-[var(--ink)]">
            Área do professor
          </p>
        </header>
        <main id="conteudo-principal">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
