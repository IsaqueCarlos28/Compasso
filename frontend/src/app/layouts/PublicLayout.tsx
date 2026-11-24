import { Outlet } from 'react-router-dom'

export function PublicLayout() {
  return (
    <div className="app-shell min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-2">
          <p className="text-xs font-bold tracking-[0.2em] text-[var(--muted)] uppercase">Compasso</p>
          <p className="text-sm text-[var(--muted)]">Professor particular de música</p>
        </header>
        <main id="conteudo-principal">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
